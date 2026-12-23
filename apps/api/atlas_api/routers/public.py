"""Public read-only endpoints. Everything here passes the server-side disclosure filter."""
from __future__ import annotations

import csv
import io
import json
from collections import Counter, defaultdict
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Response
from sqlalchemy import func, or_, select

from atlas_analytics import observations as obs
from atlas_analytics.compat import BASIS_FIELDS, compare_faf_editions, compare_metrics
from atlas_research.index import get_index
from sector_core import models as m
from sector_core.disclosure import public_filter, scrub
from sector_core.registry import CONTENT_TYPES, PREFIX_TO_TYPE, REL_NATURE
from sector_core.settings import get_settings

from ..deps import Db

router = APIRouter()


# ----------------------------------------------------------------------------- helpers
def _sources(db, slugs: list[str]) -> list[dict]:
    if not slugs:
        return []
    rows = {s.slug: s for s in db.scalars(select(m.Source).where(m.Source.slug.in_(slugs)))}
    return [{"slug": s, "name": rows[s].name, "publisher": rows[s].publisher, "url": rows[s].url or None, "license": rows[s].license}
            for s in slugs if s in rows]


def _node_lookup(db, keys: list[str]) -> dict[str, m.KnowledgeGraphNode]:
    if not keys:
        return {}
    return {n.key: n for n in db.scalars(select(m.KnowledgeGraphNode).where(m.KnowledgeGraphNode.key.in_(keys), public_filter(m.KnowledgeGraphNode)))}


def _list_item(ct, rec) -> dict:
    d = {"slug": rec.slug, "name": rec.name, "category": rec.category, "summary": rec.summary, "route": ct.route_for(rec),
         "classification": rec.classification, "last_verified": rec.last_verified.isoformat() if rec.last_verified else None}
    for col in ct.columns:
        d[col] = getattr(rec, col)
    if ct.table == "transport_modes":
        d["question"] = (rec.details or {}).get("visitor_question")
    if ct.table == "technologies":
        d["layer"] = (rec.details or {}).get("layer")
    if ct.table == "security_controls":
        d["csf_function"] = (rec.details or {}).get("csf_function")
        d["threats_addressed"] = (rec.details or {}).get("threats_addressed") or []
    if ct.table == "glossary_terms":
        d["details"] = rec.details or {}
    if ct.table == "materials":
        d["sctg"] = (rec.extra or {}).get("sctg") or []
    if ct.table == "learning_courses":
        d["lessons"] = len(rec.modules)
        d["questions"] = len(rec.quizzes)
    if ct.table == "organizations":
        d["parent"] = rec.parent_slug
    return d


# ----------------------------------------------------------------------------- generic content
@router.get("/content/{table}", tags=["content"])
def list_content(table: str, db: Db, q: str | None = None, category: str | None = None, module: str | None = None,
                 mode: str | None = None, kind: str | None = None, doc_type: str | None = None) -> dict:
    ct = CONTENT_TYPES.get(table)
    if ct is None:
        raise HTTPException(404, "Unknown content type")
    query = select(ct.model).where(public_filter(ct.model)).order_by(ct.model.id)
    if category:
        query = query.where(ct.model.category == category)
    if module and hasattr(ct.model, "module"):
        query = query.where(ct.model.module == module)
    if doc_type and hasattr(ct.model, "doc_type"):
        query = query.where(ct.model.doc_type == doc_type)
    if q:
        like = f"%{q.lower()}%"
        query = query.where(or_(func.lower(ct.model.name).like(like), func.lower(ct.model.summary).like(like)))
    if kind and hasattr(ct.model, "kind"):
        query = query.where(ct.model.kind == kind)
    rows = list(db.scalars(query))
    if mode and hasattr(ct.model, "modes"):
        rows = [r for r in rows if mode in (r.modes or [])]
    cats = Counter(r.category for r in db.scalars(select(ct.model).where(public_filter(ct.model))) if r.category)
    items = [_list_item(ct, r) for r in rows]
    if table == "glossary_terms":  # terms have no page of their own, so the list carries their sources
        for item, r in zip(items, rows, strict=True):
            item["sources"] = _sources(db, r.source_refs or [])
    return {"type": table, "label": ct.label, "count": len(rows), "categories": [{"name": k, "count": v} for k, v in cats.items()], "items": items}


@router.get("/content/{table}/{slug}", tags=["content"])
def get_content(table: str, slug: str, db: Db) -> dict:
    ct = CONTENT_TYPES.get(table)
    if ct is None:
        raise HTTPException(404, "Unknown content type")
    rec = db.scalar(select(ct.model).where(ct.model.slug == slug, public_filter(ct.model)))
    if rec is None:
        # A retracted record says so, and nothing else: old links must not disclose the withdrawn text.
        withdrawn = db.scalar(select(ct.model.id).where(ct.model.slug == slug, ct.model.status == "archived"))
        raise HTTPException(410, "This record was withdrawn after editorial review.") if withdrawn else HTTPException(404, "Not found")
    key = f"{ct.prefix}:{slug}"
    out = _list_item(ct, rec) | {"key": key, "type": table, "type_label": ct.label, "details": rec.details or {}, "sources": _sources(db, rec.source_refs or [])}
    # Related entities come from the knowledge graph (both directions), so they always resolve to real, public records.
    edges = list(db.scalars(select(m.KnowledgeGraphEdge).where(
        or_(m.KnowledgeGraphEdge.source_key == key, m.KnowledgeGraphEdge.target_key == key), public_filter(m.KnowledgeGraphEdge))))
    others = [e.target_key if e.source_key == key else e.source_key for e in edges]
    nodes = _node_lookup(db, others)
    related = []
    for e in edges:
        other = e.target_key if e.source_key == key else e.source_key
        n = nodes.get(other)
        if n is None or n.type == "Source":
            continue
        related.append({"key": other, "label": n.label, "type": n.type, "route": n.route, "rel": e.rel_type,
                        "direction": "out" if e.source_key == key else "in", "confidence": e.confidence})
    out["related"] = related
    if table == "regulatory_documents":
        out["versions"] = [{"label": v.label, "date": v.date, "change_summary": v.change_summary} for v in rec.versions]
    elif table == "incidents":
        out["lessons"] = [{"lesson": l.lesson, "kind": l.kind, "evidence_status": l.evidence_status} for l in rec.lessons]
    elif table == "learning_courses":
        out["modules"] = [{"slug": x.slug, "title": x.title, "body": x.body, "key_terms": x.key_terms, "see_also": x.see_also} for x in rec.modules]
        out["quiz"] = [{"id": x.id, "question": x.question, "options": x.options} for x in rec.quizzes]  # answers are checked server-side
    elif table == "industry_categories":
        out["crosswalk"] = [{"system": c.system, "code": c.code, "title": c.title, "note": c.note}
                            for c in db.scalars(select(m.IndustryClassification).where(m.IndustryClassification.industry_category_id == rec.id))]
    elif table == "transport_modes":
        regions = obs.region_names(db)
        ind = (rec.details or {}).get("indicator") or {}
        o = obs.latest(db, ind["metric"], ind["entity"]) if ind.get("metric") else None
        out["indicator"] = obs.full(o, regions) if o else None
        out["archetypes"] = [{"slug": a.slug, "name": a.name, "kind": a.kind, "summary": a.summary, "route": f"/encyclopedia/{a.slug}"}
                             for a in db.scalars(select(m.Archetype).where(public_filter(m.Archetype)).order_by(m.Archetype.id)) if slug in (a.modes or [])]
    elif table == "materials":
        rows = []
        for code in (rec.extra or {}).get("sctg") or []:
            for metric in ("freight-tons", "freight-value", "freight-ton-miles"):
                o = obs.latest(db, metric, f"sctg:{code}")
                if o:
                    rows.append(obs.compact(o))
        out["statistics"] = rows
    return scrub(out)


@router.post("/courses/{slug}/check", tags=["content"])
def check_quiz(slug: str, answers: dict[str, int], db: Db) -> dict:
    """Score a quiz attempt. Nothing is stored: guest progress lives in the browser."""
    course = db.scalar(select(m.LearningCourse).where(m.LearningCourse.slug == slug, public_filter(m.LearningCourse)))
    if course is None:
        raise HTTPException(404, "Not found")
    results, correct = [], 0
    for q in course.quizzes:
        chosen = answers.get(str(q.id))
        ok = chosen == q.answer_index
        correct += ok
        results.append({"id": q.id, "chosen": chosen, "correct": ok, "answer_index": q.answer_index, "explanation": q.explanation})
    total = len(course.quizzes)
    return {"course": slug, "correct": correct, "total": total, "passed": total > 0 and correct / total >= 0.7, "results": results}


# ----------------------------------------------------------------------------- overview
@router.get("/overview", tags=["statistics"])
def overview(db: Db) -> dict:
    regions = obs.region_names(db)
    sector = db.scalar(select(m.Sector).where(m.Sector.is_primary.is_(True)))

    def kpi(id_: str, label: str, metric: str, entity: str, *, dataset: str | None = None, period: str | None = None, group: str = "Economy", note: str | None = None):
        if period:
            rows = obs.fetch(db, metric=metric, entity_key=entity, region="US", dataset=dataset, period=period)
            o = rows[0] if rows else None
        else:
            o = obs.latest(db, metric, entity, dataset=dataset)
        if o is None:
            return None
        return {"id": id_, "label": label, "group": group, "note": note, "observation": obs.full(o, regions)}

    specs = [
        ("freight-tons", "Goods moved", "freight-tons", "fafmode:total", dict(group="Freight", note="Modeled estimate. Each shipment's weight is counted once, not once per leg.")),
        ("freight-ton-miles", "Freight ton-miles", "freight-ton-miles", "fafmode:total", dict(group="Freight", note="Domestic distance only.")),
        ("freight-value", "Value of goods moved", "freight-value", "fafmode:total", dict(group="Freight", note="Value of the goods in 2017 prices, not transport revenue.")),
        ("rail-carloads", "Rail carloads", "rail-carloads", "mode:freight-rail", dict(group="Freight")),
        ("rail-intermodal", "Rail intermodal units", "rail-intermodal-units", "mode:freight-rail", dict(group="Freight", note="Do not add to carloads.")),
        ("transit-boardings", "Transit boardings", "transit-boardings", "ntd:total", dict(group="Passengers", note="Boardings, not people. Each agency reports for its own fiscal year.")),
        ("transit-pmt", "Transit passenger-miles", "transit-passenger-miles", "ntd:total", dict(group="Passengers", note="Full reporters only.")),
        ("air-passengers", "Airline passengers", "airline-enplanements", "service:airline-total", dict(group="Passengers", note="Counts each flight boarded. Not comparable with transit boardings.")),
        ("vmt", "Vehicle-miles traveled", "vehicle-miles", "mode:highway-motor-carrier", dict(group="Infrastructure and service", note="All motor vehicles, cars included.")),
        ("transit-vrm", "Transit service supplied", "transit-vehicle-revenue-miles", "ntd:total", dict(group="Infrastructure and service")),
        ("postal-points", "Postal delivery points", "postal-delivery-points", "mode:postal-shipping", dict(group="Infrastructure and service", note="U.S. Postal Service only.")),
        ("jobs", "Private transportation and warehousing jobs", "employment", "naics:48-49", dict(group="Economy", note="Leaves out the Postal Service, public transit staff and self-employed drivers.")),
        ("gdp-share", "Transportation-related share of GDP", "gdp-share", "sector:transportation-systems", dict(group="Economy", note="Final demand, including vehicles and fuel.")),
        ("capital", "Transportation capital stock", "transport-capital-stock", "series:capital-total", dict(group="Economy")),
        ("diesel", "On-highway diesel price", "diesel-price", "series:on-highway-diesel", dict(group="Economy")),
        ("ghg", "Share of U.S. greenhouse gas emissions", "ghg-share", "sector:transportation-systems", dict(group="Economy", note="A national share, not an intensity factor.")),
    ]
    kpis = [k for k in (kpi(i, label, mt, e, **kw) for i, label, mt, e, kw in specs) if k]

    not_available = [
        {"label": "Pipeline mileage", "reason": "The Pipeline and Hazardous Materials Safety Administration's data pages refuse automated access, so the figure could not be checked.",
         "steps": "Open PHMSA's annual report mileage page in a browser, record the national totals by commodity, and add them to data/seeds/manual_observations.yaml for review.", "source": None},
        {"label": "Waterborne tonnage and container volume", "reason": "The Army Corps of Engineers' statistics site refuses automated access, and the BTS column has no documented unit.",
         "steps": "Request the national summary tables from the Waterborne Commerce Statistics Center and load national totals only.", "source": "bts-mts"},
        {"label": "Private parcel volume", "reason": "No official national count exists that this Atlas could verify. Postal Service totals do not show it.", "steps": "None. Do not estimate it from Postal Service figures.", "source": "usps-facts"},
        {"label": "Intercity rail passengers", "reason": "The BTS column has no documented unit and the operator's report page refuses automated access.", "steps": "Transcribe the fiscal-year total from the operator's published report.", "source": "bts-mts"},
        {"label": "FAF6 (2022 base year)", "reason": "The publisher's download page refused automated access.", "steps": "Download it in a browser, run the FAF adapter on the file as a separate dataset, and never join it to FAF5.", "source": "faf5"},
    ]

    dims = obs.distinct_dimensions(db)
    years = sorted({d["period"][:4] for d in dims if d["period"][:4].isdigit() and not d["metric"].endswith("-projected")})
    datasets = []
    for ds in db.scalars(select(m.Dataset).order_by(m.Dataset.name)):
        pub = [v for v in ds.versions if v.status == "published"]
        latest = pub[-1] if pub else None
        datasets.append({"slug": ds.slug, "name": ds.name, "source": ds.source.name, "loaded": latest is not None,
                         "retrieved_at": latest.retrieved_at.isoformat() if latest else None, "row_count": latest.row_count if latest else None,
                         "update_frequency": ds.update_frequency})
    return {
        "sector": {"slug": sector.slug, "name": sector.name, "number": sector.number, "description": sector.description, "srma": sector.srma,
                   "sources": _sources(db, ["cisa-transportation", "cisa-sectors"])},
        "headline": [next(k for k in kpis if k["id"] == i) for i in ("freight-tons", "transit-boardings", "jobs") if any(k["id"] == i for k in kpis)],
        "kpis": kpis, "not_available": not_available,
        "coverage": {
            **{k: db.scalar(select(func.count()).select_from(CONTENT_TYPES[t].model).where(public_filter(CONTENT_TYPES[t].model))) or 0
               for k, t in (("modes", "transport_modes"), ("archetypes", "transport_archetypes"), ("terms", "glossary_terms"), ("courses", "learning_courses"),
                            ("controls", "security_controls"), ("cases", "incidents"), ("regulations", "regulatory_documents"))},
            "metrics_loaded": len({d["metric"] for d in dims}),
            "observations": sum(d["n"] for d in dims),
            "first_year": years[0] if years else None, "last_year": years[-1] if years else None,
            "datasets_loaded": sum(1 for d in datasets if d["loaded"]), "datasets_registered": len(datasets),
        },
        "datasets": datasets,
    }


# ----------------------------------------------------------------------------- observations
@router.get("/metrics", tags=["statistics"])
def metrics(db: Db) -> dict:
    dims = obs.distinct_dimensions(db)
    by_metric: dict[str, dict[str, Any]] = {}
    for d in dims:
        e = by_metric.setdefault(d["metric"], {"entities": {}, "levels": set(), "periods": set(), "n": 0})
        e["entities"][d["entity_key"]] = d["entity_label"]
        e["levels"].add(d["level"]); e["periods"].add(d["period"]); e["n"] += d["n"]
    out = []
    for mt in db.scalars(select(m.Metric).order_by(m.Metric.domain, m.Metric.name)):
        e = by_metric.get(mt.slug)
        out.append({"slug": mt.slug, "name": mt.name, "definition": mt.definition, "unit": mt.unit, "domain": mt.domain,
                    "methodology": mt.methodology, "limitations": mt.limitations, "observations": e["n"] if e else 0,
                    **{k: getattr(mt, k) for k in BASIS_FIELDS},
                    "entities": [{"key": k, "label": v} for k, v in sorted(e["entities"].items())] if e else [],
                    "levels": sorted(e["levels"]) if e else [], "periods": sorted(e["periods"]) if e else []})
    return {"metrics": out}


@router.get("/compatibility", tags=["statistics"])
def compatibility(db: Db, a: str, b: str) -> dict:
    """May two measures share a chart? Answers with reasons."""
    rows = {x.slug: x for x in db.scalars(select(m.Metric).where(m.Metric.slug.in_([a, b])))}
    if a not in rows or b not in rows:
        raise HTTPException(404, "Unknown measure")
    return {"a": a, "b": b, **compare_metrics(*({k: getattr(rows[x], k) for k in ("unit", *BASIS_FIELDS)} for x in (a, b)))}


@router.get("/compatibility/faf", tags=["statistics"])
def faf_compatibility(a: str = Query(..., max_length=40), b: str = Query(..., max_length=40)) -> dict:
    return compare_faf_editions(a, b)


@router.get("/observations", tags=["statistics"])
def observations(db: Db, metric: str | None = None, entity: str | None = None, region: str | None = None, level: str | None = None,
                 period: str | None = None, dataset: str | None = None, domain: str | None = None, version: int | None = None,
                 format: str = Query("json", pattern="^(json|csv)$"), limit: int = Query(2000, ge=1, le=20000)) -> Any:
    rows = obs.fetch(db, limit=limit, metric=metric, entity_key=entity, region=region, region_level=level, period=period,
                     dataset=dataset, domain=domain, version_id=version)
    regions = obs.region_names(db)
    if format == "csv":
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["metric", "metric_definition", "entity_key", "entity_label", "region_code", "region_name", "period", "value", "unit",
                    "suppression_status", "quality_flag", "coverage", "note", "source", "source_url", "dataset", "dataset_version", "retrieved_at",
                    "last_verified", "release_vintage", "measure_type", "price_basis", "geographic_basis", "time_basis", "methodology", "limitations"])
        for o in rows:
            v, ds = o.dataset_version, o.dataset_version.dataset
            # An empty value cell means "missing/suppressed" (see suppression_status). It is never written as 0.
            w.writerow([o.metric.slug, o.metric.definition, o.entity_key, o.entity_label, o.region_code, regions[o.region_code].name, o.period,
                        "" if o.value is None else int(o.value) if o.value == int(o.value) else repr(o.value), o.unit, o.suppression_status,
                        o.quality_flag or "", o.coverage or "", o.note or "", o.source.name, o.source.url or "", ds.slug, v.version_label,
                        v.retrieved_at.isoformat(), v.verified_at.isoformat() if v.verified_at else "", v.release_vintage or "",
                        o.metric.measure_type or "", o.metric.price_basis or "", o.metric.geographic_basis or "", o.metric.time_basis or "", ds.methodology or "", ds.limitations or ""])
        name = "-".join(filter(None, ["atlas", metric, entity.replace(":", "") if entity else None, period])) or "atlas-observations"
        return Response(buf.getvalue(), media_type="text/csv; charset=utf-8", headers={"Content-Disposition": f'attachment; filename="{name}.csv"'})
    prov: dict[str, dict] = {}
    for o in rows:
        prov.setdefault(o.dataset_version.dataset.slug, obs.provenance(o) | {"metric": None})
    return {"count": len(rows), "truncated": len(rows) == limit, "rows": [obs.compact(o) | {"region_name": regions[o.region_code].name} for o in rows],
            "provenance": prov}


@router.get("/observations/{obs_id}", tags=["statistics"])
def observation(obs_id: int, db: Db) -> dict:
    o = db.scalar(select(m.StatisticalObservation).where(m.StatisticalObservation.id == obs_id, public_filter(m.StatisticalObservation)))
    if o is None or o.dataset_version.status != "published":
        raise HTTPException(404, "Not found")
    return obs.full(o, obs.region_names(db))


# ----------------------------------------------------------------------------- industries
@router.get("/industries", tags=["taxonomy"])
def industries(db: Db) -> dict:
    est: dict[str, Any] = {}
    period = None
    latest = obs.latest(db, "establishments", "naics:48-49", dataset="bls-qcew")
    if latest is not None:
        period = latest.period
        for o in obs.fetch(db, metric="establishments", region="US", dataset="bls-qcew", period=period):
            est[o.entity_key.split(":")[1]] = o.value
    rows = list(db.scalars(select(m.Industry).order_by(m.Industry.code)))
    cats = list(db.scalars(select(m.IndustryCategory).where(public_filter(m.IndustryCategory)).order_by(m.IndustryCategory.id)))
    cw = defaultdict(list)
    for c in db.scalars(select(m.IndustryClassification)):
        cw[c.industry_category_id].append({"system": c.system, "code": c.code, "title": c.title, "note": c.note})
    prov = obs.provenance(latest) if latest else None
    return {
        "classification_system": rows[0].classification_system if rows else None,
        "industries": [{"code": r.code, "title": r.title, "level": r.level, "parent": r.parent_code, "description": r.description, "examples": r.examples,
                        "establishments": est.get(r.code)} for r in rows],
        "establishments_period": period, "establishments_provenance": prov,
        "ecosystem": [{"slug": c.slug, "name": c.name, "summary": c.summary, "details": c.details, "crosswalk": cw.get(c.id, []), "route": f"/ecosystem/{c.slug}"} for c in cats],
        "note": "NAICS 48-49 is a statistical proxy for the sector. Establishment counts are private employers only. The wider ecosystem categories are classified elsewhere in NAICS and are not added to these counts.",
        "sources": _sources(db, ["census-naics"]),
    }


@router.get("/industries/{code}", tags=["taxonomy"])
def industry(code: str, db: Db) -> dict:
    ind = db.scalar(select(m.Industry).where(m.Industry.code == code))
    if ind is None:
        raise HTTPException(404, "Not found")
    regions = obs.region_names(db)
    children = list(db.scalars(select(m.Industry).where(m.Industry.parent_code == code).order_by(m.Industry.code)))
    chain, cur = [], ind
    while cur.parent_code:
        cur = db.scalar(select(m.Industry).where(m.Industry.code == cur.parent_code))
        if cur is None:
            break
        chain.insert(0, {"code": cur.code, "title": cur.title})
    national = obs.fetch(db, entity_key=f"naics:{code}", region="US")
    series: dict[str, list] = defaultdict(list)
    for o in national:
        series[f"{o.metric.slug}|{o.dataset_version.dataset.slug}"].append(o)
    stats = []
    for key, rows in series.items():
        last = [r for r in rows if r.value is not None][-1:] or rows[-1:]
        stats.append({"metric": rows[0].metric.slug, "dataset": rows[0].dataset_version.dataset.slug, "latest": obs.full(last[0], regions),
                      "series": [{"period": r.period, "value": r.value, "suppression_status": r.suppression_status, "quality_flag": r.quality_flag} for r in rows]})
    return {"code": ind.code, "title": ind.title, "level": ind.level, "classification_system": ind.classification_system, "description": ind.description,
            "examples": ind.examples, "ancestors": chain, "children": [{"code": c.code, "title": c.title, "description": c.description} for c in children],
            "statistics": stats,
            "sources": _sources(db, ind.source_refs or [])}


# ----------------------------------------------------------------------------- atlas (state-level only)
@router.get("/atlas/options", tags=["atlas"])
def atlas_options(db: Db) -> dict:
    dims = [d for d in obs.distinct_dimensions(db) if d["level"] == "state"]
    metrics_ = {x.slug: x for x in db.scalars(select(m.Metric))}
    layers: dict[str, dict] = {}
    for d in dims:
        mt = metrics_[d["metric"]]
        layer = layers.setdefault(d["metric"], {"metric": mt.slug, "name": mt.name, "unit": mt.unit, "domain": mt.domain, "panel": mt.panel, "definition": mt.definition,
                                                "limitations": mt.limitations, "geographic_basis": mt.geographic_basis, "periods": set(), "entities": {}})
        layer["periods"].add(d["period"])
        layer["entities"][d["entity_key"]] = d["entity_label"]
    out = []
    for layer in layers.values():
        layer["periods"] = sorted(layer["periods"])
        layer["entities"] = [{"key": k, "label": v} for k, v in sorted(layer["entities"].items())]
        out.append(layer)
    return {"layers": sorted(out, key=lambda x: (x["panel"] or "", x["name"])),
            "geography": "States and the District of Columbia. The Atlas does not publish statistics below state level, and it never shows flows between places."}


# Measures that add up across states, so that a state's share of the national total means something.
_ADDITIVE_UNITS = ("thousand short tons", "million 2017 dollars", "million short ton-miles", "unlinked passenger trips", "passenger-miles", "vehicle revenue miles",
                   "vehicle revenue hours", "current dollars", "establishments", "jobs")


@router.get("/atlas/compare", tags=["atlas"])
def atlas_compare(db: Db, a: str = "13", b: str = "US") -> dict:
    """Two states, or a state and the nation, on the same measures and the same period."""
    regions = obs.region_names(db)
    if any(x not in regions or regions[x].level not in ("state", "nation") for x in (a, b)) or a == b:
        raise HTTPException(422, "Choose two different places: states, D.C. or US")
    def index(code: str) -> dict:
        return {(o.metric.slug, o.entity_key, o.period): o for o in obs.fetch(db, region=code)}
    left, right, nation = index(a), index(b), index("US")
    latest: dict[tuple[str, str], str] = {}
    for metric, entity, period in left.keys() & right.keys():
        if metric.endswith("-projected"):
            continue
        latest[(metric, entity)] = max(period, latest.get((metric, entity), ""))
    rows = []
    for (metric, entity), period in sorted(latest.items(), key=lambda kv: (left[(*kv[0], kv[1])].metric.panel or "", left[(*kv[0], kv[1])].metric.name, kv[0][1])):
        x, y, n = left[(metric, entity, period)], right[(metric, entity, period)], nation.get((metric, entity, period))
        share = lambda o: round(o.value / n.value * 100, 2) if n and n.value and o.value is not None and o.unit in _ADDITIVE_UNITS and o.region_code != "US" else None  # noqa: E731
        rows.append({"metric": metric, "name": x.metric.name, "panel": x.metric.panel, "unit": x.unit, "entity": {"key": entity, "label": x.entity_label}, "period": period,
                     "a": {"value": x.value, "suppression_status": x.suppression_status, "share_of_us_percent": share(x)},
                     "b": {"value": y.value, "suppression_status": y.suppression_status, "share_of_us_percent": share(y)},
                     "geographic_basis": x.metric.geographic_basis, "dataset": x.dataset_version.dataset.slug, "observation_ids": [x.id, y.id]})
    place = lambda c: {"code": c, "name": regions[c].name, "abbrev": regions[c].abbrev, "level": regions[c].level}  # noqa: E731
    return {"a": place(a), "b": place(b), "rows": rows, "note": "Each row uses one measure and one period for both places. Bigger is not better: states differ in size, and these measures do not rate performance."}


@router.get("/atlas/data", tags=["atlas"])
def atlas_data(db: Db, metric: str, period: str, entity: str = "naics:48-49", base_period: str | None = None) -> dict:
    regions = obs.region_names(db)
    if base_period:
        if base_period >= period:
            raise HTTPException(422, "The first year must come before the second")
        new = {o.region_code: o for o in obs.fetch(db, metric=metric, entity_key=entity, period=period)}
        old = {o.region_code: o for o in obs.fetch(db, metric=metric, entity_key=entity, period=base_period)}
        if not new:
            raise HTTPException(404, "No data for this selection")
        rows, national, sample = [], None, next(iter(new.values()))
        for code, o in new.items():
            b = old.get(code)
            v = obs.pct_change(o.value, b.value if b else None)
            row = {"code": code, "abbrev": regions[code].abbrev, "name": regions[code].name, "value": None if v is None else round(v, 1),
                   "suppression_status": "none" if v is not None else "not_available", "quality_flag": None,
                   "detail": f"{f'{b.value:,.0f}' if b and b.value is not None else 'withheld'} → {f'{o.value:,.0f}' if o.value is not None else 'withheld'} {o.unit}"}
            if code == "US":
                national = row
            elif regions[code].level == "state":
                rows.append(row)
        return {"metric": {"slug": metric, "name": f"Change in {sample.metric.name.lower()}, {base_period} to {period}", "unit": "percent",
                           "definition": f"Percentage change computed by the Atlas from one dataset version. {sample.metric.definition}", "limitations": "Only where both years are published. Small states can show large percentage changes."},
                "period": f"{base_period}/{period}", "entity": {"key": entity, "label": sample.entity_label}, "rows": rows, "national": national,
                "provenance": obs.provenance(sample) | {"metric": None}, "derived": True, "diverging": True}
    data = obs.fetch(db, metric=metric, entity_key=entity, period=period)
    if not data:
        raise HTTPException(404, "No data for this selection")
    rows, national = [], None
    for o in data:
        r = regions[o.region_code]
        row = {"code": o.region_code, "abbrev": r.abbrev, "name": r.name, "value": o.value, "suppression_status": o.suppression_status,
               "quality_flag": o.quality_flag, "detail": o.note}
        if r.level == "nation":
            national = row
        elif r.level == "state":
            rows.append(row)
    sample = data[0]
    p = obs.provenance(sample)
    return {"metric": p["metric"], "period": period, "entity": {"key": entity, "label": sample.entity_label}, "rows": rows, "national": national,
            "coverage": next((o.coverage for o in data if o.region_code != "US"), sample.coverage), "provenance": p, "derived": False, "diverging": False}


@router.get("/atlas/region/{code}", tags=["atlas"])
def atlas_region(code: str, db: Db) -> dict:
    regions = obs.region_names(db)
    r = regions.get(code)
    if r is None or r.level not in ("state", "nation"):
        raise HTTPException(404, "Unknown region")
    data = obs.fetch(db, region=code)
    by: dict[tuple[str, str], list] = defaultdict(list)
    for o in data:
        by[(o.metric.slug, o.entity_key)].append(o)
    measures = []
    for rows in by.values():
        last = rows[-1]
        measures.append({"latest": obs.full(last, regions), "series": [{"period": x.period, "value": x.value, "suppression_status": x.suppression_status} for x in rows]})
    return {"region": {"code": r.code, "abbrev": r.abbrev, "name": r.name, "level": r.level, "census_region": r.census_region},
            "measures": sorted(measures, key=lambda x: (x["latest"]["metric"]["panel"] or "", x["latest"]["metric"]["name"], x["latest"]["entity"]["key"])),
            "note": "Blank cells are withheld or unavailable values, not zeros."}


# ----------------------------------------------------------------------------- knowledge graph
GUIDED_PATHS = [
    {"slug": "one-load", "title": "One load, from order to proof of delivery", "description": "How one shipment becomes several legs without becoming more cargo.",
     "keys": ["concept:order", "concept:shipment", "concept:leg", "mode:highway-motor-carrier", "mode:freight-rail", "concept:proof-of-delivery", "concept:invoice"]},
    {"slug": "one-journey", "title": "One journey, two boardings", "description": "Why boardings, journeys and people are three different counts.",
     "keys": ["concept:journey", "concept:unlinked-trip", "concept:transfer", "mode:mass-transit-passenger-rail", "metric:transit-boardings"]},
    {"slug": "records-outage", "title": "When the records are unavailable", "description": "From a threat to the practices that keep paperwork moving.",
     "keys": ["threat:records-unavailable", "control:manual-intake-procedure", "control:recovery-test-records", "concept:proof-of-delivery", "regulation:nist-csf-2"]},
    {"slug": "sector-links", "title": "What transportation needs, and who needs it", "description": "Sector-level dependencies, each with a direction and a source.",
     "keys": ["sector:transportation-systems", "sector:energy", "sector:communications", "sector:critical-manufacturing", "sector:dams"]},
]


def _graph_payload(db, nodes: list[m.KnowledgeGraphNode], edges: list[m.KnowledgeGraphEdge]) -> dict:
    keys = {n.key for n in nodes}
    return {
        "nodes": [{"key": n.key, "type": n.type, "label": n.label, "route": n.route, "classification": n.classification} for n in nodes],
        "edges": [{"id": e.id, "source": e.source_key, "target": e.target_key, "rel": e.rel_type, "nature": REL_NATURE.get(e.rel_type, "association"), "confidence": e.confidence,
                   "verification_status": e.verification_status} for e in edges if e.source_key in keys and e.target_key in keys],
    }


@router.get("/graph", tags=["knowledge graph"])
def graph(db: Db, types: str | None = None, rels: str | None = None, q: str | None = None, center: str | None = None,
          depth: int = Query(1, ge=1, le=2), path: str | None = None, limit: int = Query(350, ge=10, le=1500)) -> dict:
    all_nodes = list(db.scalars(select(m.KnowledgeGraphNode).where(public_filter(m.KnowledgeGraphNode))))
    all_edges = list(db.scalars(select(m.KnowledgeGraphEdge).where(public_filter(m.KnowledgeGraphEdge))))
    meta = {"types": dict(Counter(n.type for n in all_nodes)), "rels": dict(Counter(e.rel_type for e in all_edges)),
            "total_nodes": len(all_nodes), "total_edges": len(all_edges),
            "guided_paths": [{k: p[k] for k in ("slug", "title", "description")} for p in GUIDED_PATHS]}
    by_key = {n.key: n for n in all_nodes}
    type_set = set(types.split(",")) if types else None
    rel_set = set(rels.split(",")) if rels else None
    edges = [e for e in all_edges if not rel_set or e.rel_type in rel_set]
    adj: dict[str, list[m.KnowledgeGraphEdge]] = defaultdict(list)
    for e in edges:
        adj[e.source_key].append(e); adj[e.target_key].append(e)

    highlight: list[str] = []
    if path:
        gp = next((p for p in GUIDED_PATHS if p["slug"] == path), None)
        if gp is None:
            raise HTTPException(404, "Unknown guided path")
        highlight = [k for k in gp["keys"] if k in by_key]
        keep = set(highlight)
        for k in highlight:
            for e in adj[k]:
                other = e.target_key if e.source_key == k else e.source_key
                if by_key[other].type not in ("Source", "Dataset"):
                    keep.add(other)
                if len(keep) > 90:
                    break
    elif center:
        if center not in by_key:
            raise HTTPException(404, "Unknown node")
        keep, frontier = {center}, {center}
        for _ in range(depth):
            nxt = set()
            for k in frontier:
                for e in adj[k]:
                    other = e.target_key if e.source_key == k else e.source_key
                    if not type_set or by_key[other].type in type_set:
                        nxt.add(other)
            frontier = nxt - keep
            keep |= nxt
    else:
        cand = [n for n in all_nodes if (not type_set or n.type in type_set)]
        if not type_set:
            cand = [n for n in cand if n.type not in ("Source", "Dataset")]  # provenance nodes are opt-in to keep the default view legible
        if q:
            ql = q.lower()
            cand = [n for n in cand if ql in n.label.lower() or ql in n.key]
        keep = {n.key for n in cand}
    nodes = [by_key[k] for k in keep]
    truncated = len(nodes) > limit
    if truncated:
        deg = Counter()
        for e in edges:
            if e.source_key in keep and e.target_key in keep:
                deg[e.source_key] += 1; deg[e.target_key] += 1
        must = set(highlight) | ({center} if center else set())
        nodes = sorted(nodes, key=lambda n: (n.key not in must, -deg[n.key]))[:limit]
    return _graph_payload(db, nodes, edges) | {"meta": meta, "truncated": truncated, "highlight": highlight,
                                              "path": next((p for p in GUIDED_PATHS if p["slug"] == path), None) if path else None}


@router.get("/graph/node", tags=["knowledge graph"])
def graph_node(key: str, db: Db) -> dict:
    n = db.scalar(select(m.KnowledgeGraphNode).where(m.KnowledgeGraphNode.key == key, public_filter(m.KnowledgeGraphNode)))
    if n is None:
        raise HTTPException(404, "Unknown node")
    edges = list(db.scalars(select(m.KnowledgeGraphEdge).where(or_(m.KnowledgeGraphEdge.source_key == key, m.KnowledgeGraphEdge.target_key == key),
                                                               public_filter(m.KnowledgeGraphEdge))))
    others = _node_lookup(db, [e.target_key if e.source_key == key else e.source_key for e in edges])
    rels = []
    for e in edges:
        other = others.get(e.target_key if e.source_key == key else e.source_key)
        if other is None:
            continue
        rels.append({"id": e.id, "rel": e.rel_type, "nature": REL_NATURE.get(e.rel_type, "association"), "direction": "out" if e.source_key == key else "in",
                     "other": {"key": other.key, "label": other.label, "type": other.type, "route": other.route},
                     "source_identifier": e.source_slug, "citation_url": e.citation_url, "evidence": e.evidence, "confidence": e.confidence,
                     "valid_from": e.valid_from, "valid_to": e.valid_to, "publication_date": e.publication_date,
                     "review_date": e.review_date.isoformat() if e.review_date else None, "verification_status": e.verification_status,
                     "disclosure_classification": e.classification})
    return {"key": n.key, "type": n.type, "label": n.label, "summary": n.summary, "route": n.route, "classification": n.classification, "relationships": rels}


@router.get("/graph/export", tags=["knowledge graph"])
def graph_export(db: Db, types: str | None = None, rels: str | None = None) -> Response:
    """Export of the approved public graph (published nodes and edges only) with edge provenance."""
    type_set = set(types.split(",")) if types else None
    rel_set = set(rels.split(",")) if rels else None
    nodes = [n for n in db.scalars(select(m.KnowledgeGraphNode).where(public_filter(m.KnowledgeGraphNode))) if not type_set or n.type in type_set]
    keys = {n.key for n in nodes}
    edges = [e for e in db.scalars(select(m.KnowledgeGraphEdge).where(public_filter(m.KnowledgeGraphEdge)))
             if e.source_key in keys and e.target_key in keys and (not rel_set or e.rel_type in rel_set)]
    payload = {"title": "Transportation Systems Intelligence Atlas - public knowledge graph", "publisher": "Applied Insight",
               "notice": "Sector-, industry- and concept-level entities only. Contains no facility, route, carrier or shipment data.",
               "nodes": [{"key": n.key, "type": n.type, "label": n.label, "summary": n.summary} for n in nodes],
               "edges": [{"source": e.source_key, "target": e.target_key, "type": e.rel_type, "source_identifier": e.source_slug, "citation_url": e.citation_url,
                          "evidence": e.evidence, "confidence": e.confidence, "verification_status": e.verification_status,
                          "review_date": e.review_date.isoformat() if e.review_date else None} for e in edges]}
    return Response(json.dumps(scrub(payload), indent=1), media_type="application/json",
                    headers={"Content-Disposition": 'attachment; filename="atlas-knowledge-graph.json"'})


# ----------------------------------------------------------------------------- relationships
@router.get("/cross-sector", tags=["relationships"])
def cross_sector(db: Db) -> dict:
    sectors = list(db.scalars(select(m.Sector).order_by(m.Sector.number)))
    rels = list(db.scalars(select(m.IndustryRelationship).where(m.IndustryRelationship.kind == "cross_sector", public_filter(m.IndustryRelationship)).order_by(m.IndustryRelationship.id)))
    by: dict[str, list] = defaultdict(list)
    for r in rels:
        by[r.details.get("sector")].append({"from": r.from_key.split(":")[1], "to": r.to_key.split(":")[1], "from_label": r.from_label, "to_label": r.to_label,
                           "type": r.rel_type, "exchanged": r.exchanged, "description": r.description, "confidence": r.confidence, "evidence_status": r.evidence_status,
                           **{k: r.details.get(k) for k in ("direction", "reciprocal", "mechanism", "uncertainty", "alternative", "lag")},
                           "nature": r.details.get("type"), "sources": _sources(db, r.source_refs or [])})
    return {"sectors": [{"slug": s.slug, "name": s.name, "number": s.number, "srma": s.srma, "is_primary": s.is_primary, "description": s.description, "flows": by.get(s.slug, [])} for s in sectors],
            "note": "Sector-level relationships only. An arrow points from the sector that provides a service to the sector that uses it. Nothing here describes a real site, route or operator.",
            "sources": _sources(db, ["cisa-sectors", "cisa-transportation"])}


@router.get("/sectors/{slug}", tags=["relationships"])
def sector(slug: str, db: Db) -> dict:
    data = next((s for s in cross_sector(db)["sectors"] if s["slug"] == slug), None)
    if data is None:
        raise HTTPException(404, "Unknown sector")
    # Only the transportation module has content here. Other sectors get their registry entry and nothing else.
    return data | {"module_available": data["is_primary"], "sources": _sources(db, ["cisa-sectors"] + ([] if data["is_primary"] else [f"cisa-{slug}-sector"]))}


# ----------------------------------------------------------------------------- search, data registry, research, route resolution
@router.get("/search", tags=["search"])
def search(db: Db, q: str = Query(..., min_length=1, max_length=120), limit: int = Query(20, ge=1, le=50), types: str | None = None) -> dict:
    hits = get_index(db).search(q, limit=limit, types=set(types.split(",")) if types else None)
    return {"query": q, "count": len(hits), "results": [{"key": d.key, "type": d.type, "type_label": d.type_label, "title": d.title,
                                                         "summary": d.summary[:260], "route": d.route, "score": round(s, 4)} for d, s in hits]}


@router.get("/data/registry", tags=["data"])
def registry(db: Db) -> dict:
    datasets = []
    for ds in db.scalars(select(m.Dataset).order_by(m.Dataset.name)):
        versions = [{"id": v.id, "label": v.version_label, "retrieved_at": v.retrieved_at.isoformat(), "last_verified": v.verified_at.isoformat() if v.verified_at else None, "release_vintage": v.release_vintage,
                     "row_count": v.row_count, "source_urls": (v.source_url or "").split("\n") if v.source_url else [], "snapshot_path": v.snapshot_path,
                     "quality": {k: v.quality_report.get(k) for k in ("rows_read", "rows_valid", "rows_rejected", "rejections", "missing_values", "notes") if k in (v.quality_report or {})}}
                    for v in ds.versions if v.status == "published" and v.classification != "rejected"]
        datasets.append({"slug": ds.slug, "name": ds.name, "description": ds.description, "methodology": ds.methodology, "limitations": ds.limitations,
                         "coverage": ds.coverage, "update_frequency": ds.update_frequency, "source": ds.source.slug, "versions": versions, "loaded": bool(versions)})
    used = Counter()
    for ct in CONTENT_TYPES.values():
        for refs in db.scalars(select(ct.model.source_refs).where(public_filter(ct.model))):
            used.update(refs or [])
    sources = [{"slug": s.slug, "name": s.name, "publisher": s.publisher, "url": s.url or None, "license": s.license, "access_method": s.access_method,
                "notes": s.notes, "content_records_citing": used.get(s.slug, 0), "datasets": [d["slug"] for d in datasets if d["source"] == s.slug]}
               for s in db.scalars(select(m.Source).order_by(m.Source.publisher, m.Source.name))]
    jobs = [{"id": j.id, "adapter": j.adapter, "dataset": j.dataset_slug, "status": j.status, "started_at": j.started_at.isoformat(),
             "rows_read": j.rows_read, "rows_loaded": j.rows_loaded, "rows_rejected": j.rows_rejected}
            for j in db.scalars(select(m.IngestionJob).order_by(m.IngestionJob.id.desc()).limit(25))]
    return {"sources": sources, "datasets": datasets, "ingestion_jobs": jobs,
            "pipeline": ["Source discovery", "Ingestion", "Validation", "Normalization", "Aggregation", "Disclosure review", "Entity resolution", "Storage", "Review", "Publication"],
            "classifications": ["public_educational", "public_statistical", "synthetic", "private_organizational", "restricted", "rejected"],
            "workflow": ["draft", "validated", "reviewed", "approved", "published", "archived"],
            "disclosure": {"min_cell_size": get_settings().min_cell_size, "finest_geography": "state"}}


@router.get("/research", tags=["research"])
def research(db: Db, q: str | None = None, theme: str | None = None, year_from: int | None = None, open_access: bool | None = None,
             limit: int = Query(60, ge=1, le=200)) -> dict:
    query = select(m.ResearchPublication).where(public_filter(m.ResearchPublication), m.ResearchPublication.is_retracted.is_not(True))
    if theme:
        query = query.where(m.ResearchPublication.theme == theme)
    if year_from:
        query = query.where(m.ResearchPublication.year >= year_from)
    if open_access is not None:
        query = query.where(m.ResearchPublication.is_open_access.is_(open_access))
    if q:
        like = f"%{q.lower()}%"
        query = query.where(or_(func.lower(m.ResearchPublication.title).like(like), m.ResearchPublication.openalex_id == q))
    rows = list(db.scalars(query.order_by(m.ResearchPublication.cited_by_count.desc()).limit(limit)))
    themes = Counter(db.scalars(select(m.ResearchPublication.theme).where(public_filter(m.ResearchPublication))))
    retrieved = db.scalar(select(func.max(m.ResearchPublication.retrieved_at)))
    return {"count": len(rows), "themes": [{"name": k, "count": v} for k, v in themes.items() if k], "retrieved_at": retrieved.isoformat() if retrieved else None,
            "items": [{"id": p.openalex_id, "title": p.title, "year": p.year, "venue": p.venue, "authors": p.authors, "cited_by_count": p.cited_by_count,
                       "topics": p.topics, "is_open_access": p.is_open_access, "url": p.url, "doi": p.doi, "publication_type": p.publication_type, "theme": p.theme,
                       "openalex_url": f"https://openalex.org/{p.openalex_id}"} for p in rows],
            "sources": _sources(db, ["openalex"]),
            "note": "Bibliographic metadata from OpenAlex, selected by fixed search queries and ranked by citations. Duplicates and works marked as retracted are left out. Inclusion is automated and is not an endorsement."}


@router.get("/evidence", tags=["export"])
def evidence(db: Db) -> Response:
    """The versioned bundle of reviewed public records that partner tools can read offline."""
    from ..evidence import build_bundle
    return Response(json.dumps(build_bundle(db), ensure_ascii=False, indent=1), media_type="application/json",
                    headers={"Content-Disposition": 'attachment; filename="transportation-evidence.json"'})


@router.get("/resolve", tags=["search"])
def resolve(db: Db, paths: str = Query(..., max_length=4000)) -> dict:
    """Resolve application paths to public titles and summaries (used by collections and briefs)."""
    wanted = [p.strip() for p in paths.split(",") if p.strip()][:40]
    nodes = {n.route: n for n in db.scalars(select(m.KnowledgeGraphNode).where(m.KnowledgeGraphNode.route.in_(wanted), public_filter(m.KnowledgeGraphNode)))}
    out = []
    for p in wanted:
        n = nodes.get(p)
        item: dict[str, Any] = {"path": p, "found": n is not None}
        if n is not None:
            item.update(title=n.label, type=n.type, summary=n.summary)
            prefix, _, slug = n.key.partition(":")
            ct = PREFIX_TO_TYPE.get(prefix)
            if ct is not None:
                rec = db.scalar(select(ct.model).where(ct.model.slug == slug, public_filter(ct.model)))
                if rec is not None:
                    item["sources"] = _sources(db, rec.source_refs or [])
        out.append(item)
    return {"items": out}

