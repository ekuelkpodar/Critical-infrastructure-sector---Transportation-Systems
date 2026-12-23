"""Load reference content and committed data snapshots into the database (idempotent).

Reference content (YAML under data/seeds) is the source of truth for encyclopedia-style records, so those
tables are rebuilt on every run. Statistical dataset versions are append-only: a version that is already
loaded is skipped, and nothing is ever overwritten. User-owned tables are never touched.
"""
from __future__ import annotations

import logging
from datetime import date
from pathlib import Path
from typing import Any

import yaml
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from atlas_ingestion.core import Snapshot, load_snapshot
from atlas_ingestion.regions import CENSUS_REGIONS, STATE_FIPS
from atlas_kg.build import build_graph
from sector_core import models as m
from sector_core.registry import CONTENT_TYPES
from sector_core.sectors import SECTOR_CONFIGS, SECTORS
from sector_core.settings import get_settings

from .revisions import reapply_revisions

log = logging.getLogger("atlas.seed")


def _date(v: Any) -> date | None:
    if isinstance(v, date):
        return v
    if isinstance(v, str) and len(v) >= 10:
        try:
            return date.fromisoformat(v[:10])
        except ValueError:
            return None
    return None


def _s(v: Any) -> str | None:
    return None if v is None else str(v)


def _upsert(session: Session, model: type, slug: str, **values: Any):
    obj = session.scalar(select(model).where(model.slug == slug))
    if obj is None:
        obj = model(slug=slug, **values)
        session.add(obj)
    else:
        for k, v in values.items():
            setattr(obj, k, v)
    return obj


def seed_core(session: Session) -> None:
    cfg = SECTOR_CONFIGS[get_settings().sector]
    for i, (slug, name, srma) in enumerate(SECTORS, start=1):
        primary = slug == cfg.slug
        _upsert(session, m.Sector, slug, number=i, name=name, srma=srma, is_primary=primary,
                description=cfg.description if primary else None, source_refs=["cisa-sectors"])

    def region(code: str, **v: Any) -> None:
        r = session.scalar(select(m.GeographicRegion).where(m.GeographicRegion.code == code))
        if r is None:
            session.add(m.GeographicRegion(code=code, **v))
    region("US", abbrev="US", name="United States", level="nation")
    for r in CENSUS_REGIONS:
        region(f"R-{r}", name=f"{r} (Census region)", level="region", parent_code="US")
    for fips, (ab, name, reg) in STATE_FIPS.items():
        region(fips, abbrev=ab, name=name, level="state", parent_code="US", census_region=reg)
    session.flush()


def seed_registry(session: Session, extra_sources: list[dict] | None = None) -> None:
    data = yaml.safe_load((get_settings().seeds_dir / "sources.yaml").read_text())
    for s in data["sources"] + (extra_sources or []):
        s = dict(s)
        _upsert(session, m.Source, s.pop("slug"), **{k: s.get(k) for k in ("name", "publisher", "url", "license", "access_method", "notes")})
    session.flush()
    src = {s.slug: s.id for s in session.scalars(select(m.Source))}
    for d in data["datasets"]:
        d = dict(d)
        _upsert(session, m.Dataset, d.pop("slug"), source_id=src[d.pop("source")], **d)
    for mt in data["metrics"]:
        mt = dict(mt)
        _upsert(session, m.Metric, mt.pop("slug"), **mt)
    session.flush()


def _load_content_file(session: Session, path: Path, sector_id: int, report: dict) -> list[dict]:
    doc = yaml.safe_load(path.read_text())
    ct = CONTENT_TYPES[doc["table"]]
    seen: set[str] = set()
    for item in doc.get("items") or []:
        item = dict(item)
        slug = item["slug"]
        if slug in seen:
            report["warnings"].append(f"{path.name}: duplicate slug {slug} skipped")
            continue
        seen.add(slug)
        values: dict[str, Any] = dict(
            sector_id=sector_id, name=item["name"], category=item.get("category"), summary=item.get("summary"),
            details=item.get("details") or {}, source_refs=item.get("sources") or [], related=item.get("related") or [],
            last_verified=_date(item.get("last_verified")), status="published",
            classification=item.get("classification", "synthetic" if ct.table == "simulation_models" else "public_educational"),
            extra={k: item[k] for k in ct.extras if item.get(k) is not None} | (item.get("extra") or {}),
        )
        for col in ct.columns:
            v = item.get(col)
            if col in ("publication_date", "revision_date", "effective_date", "date"):
                v = _s(v)
            if v is not None or col not in ("module", "level", "kind", "modes", "position"):
                values[col] = v
        if ct.table == "organizations":
            values["parent_slug"] = item.get("parent")
        obj = ct.model(slug=slug, **values)
        if ct.table == "regulatory_documents":
            obj.versions = [m.RegulatoryVersion(position=i, label=str(v.get("label")), date=_s(v.get("date")), change_summary=v.get("change_summary"))
                            for i, v in enumerate(item.get("versions") or [])]
        elif ct.table == "incidents":
            obj.lessons = [m.IncidentLesson(position=i, lesson=l["lesson"], kind=l.get("kind", "safety_lesson"), evidence_status=l.get("evidence_status", "verified"))
                           for i, l in enumerate(item.get("lessons") or [])]
        elif ct.table == "learning_courses":
            obj.modules = [m.LearningModule(position=i, slug=mod["slug"], title=mod["title"], body=mod.get("body") or [],
                                            key_terms=mod.get("key_terms") or [], see_also=mod.get("see_also") or [])
                           for i, mod in enumerate(item.get("modules") or [])]
            obj.quizzes = [m.Quiz(position=i, question=q["q"], options=q["options"], answer_index=int(q["answer"]), explanation=q.get("explain"))
                           for i, q in enumerate(item.get("quiz") or []) if 0 <= int(q["answer"]) < len(q["options"])]
        session.add(obj)
        session.flush()
        if ct.table == "industry_categories":
            for cw in item.get("crosswalk") or []:
                session.add(m.IndustryClassification(industry_category_id=obj.id, system=str(cw.get("system", "NAICS2022")), code=str(cw["code"]),
                                                     title=cw.get("title"), note=cw.get("note")))
        report["content"][ct.table] = report["content"].get(ct.table, 0) + 1
    return doc.get("sources") or []


def seed_content(session: Session, report: dict) -> None:
    settings = get_settings()
    sector = session.scalar(select(m.Sector).where(m.Sector.is_primary.is_(True)))
    files = sorted((settings.seeds_dir / "content").glob("*.yaml")) + sorted(settings.synthetic_dir.glob("*.content.yaml"))
    extra_sources: list[dict] = []
    for f in files:
        extra_sources.extend(yaml.safe_load(f.read_text()).get("sources") or [])
    seed_registry(session, extra_sources)

    # Reference tables are rebuilt from the files (children cascade through the ORM).
    session.execute(delete(m.KnowledgeGraphEdge))
    session.execute(delete(m.KnowledgeGraphNode))
    for model in (m.IndustryClassification, m.RegulatoryVersion, m.IncidentLesson, m.LearningModule, m.Quiz, m.IndustryRelationship, m.Industry):
        session.execute(delete(model))
    for ct in CONTENT_TYPES.values():
        session.execute(delete(ct.model))
    session.flush()
    for f in files:
        _load_content_file(session, f, sector.id, report)

    tax = settings.seeds_dir / "taxonomy.yaml"
    if tax.exists():
        doc = yaml.safe_load(tax.read_text())
        for ind in doc["industries"]:
            session.add(m.Industry(sector_id=sector.id, classification_system=doc.get("system", "NAICS2022"), code=str(ind["code"]), title=ind["title"],
                                   level=int(ind["level"]), parent_code=_s(ind.get("parent")), description=ind.get("description"),
                                   examples=ind.get("examples") or [], source_refs=["census-naics"]))
            report["content"]["industries"] = report["content"].get("industries", 0) + 1

    rel = settings.seeds_dir / "relationships.yaml"
    if rel.exists():
        doc = yaml.safe_load(rel.read_text())
        names = {s.slug: s.name for s in session.scalars(select(m.Sector))}
        for cs in doc.get("cross_sector") or []:
            other = cs["sector"]
            if other not in names:
                report["warnings"].append(f"relationships.yaml: unknown sector {other}")
                continue
            flows = cs.get("flows") or []
            directions = {f["direction"] for f in flows}
            for fl in flows:
                a, b = (other, sector.slug) if fl["direction"] == "to_transportation" else (sector.slug, other)
                evidence = fl.get("evidence_status", "editorial")
                if len(directions) == 2 and evidence != "documented":
                    report["warnings"].append(f"relationships.yaml: {other} is linked both ways but {fl['direction']} has no documented source; link skipped")
                    continue
                session.add(m.IndustryRelationship(
                    kind="cross_sector", from_key=f"sector:{a}", from_label=names[a], to_key=f"sector:{b}", to_label=names[b],
                    rel_type="SUPPLIES_CATEGORY", exchanged=fl.get("exchanged"), description=fl.get("description"),
                    confidence="high" if evidence == "documented" else "low", evidence_status=evidence, source_refs=fl.get("sources") or [],
                    details={"sector": other, "direction": fl["direction"], "reciprocal": len(directions) == 2,
                             **{k: fl.get(k) for k in ("type", "mechanism", "uncertainty", "alternative", "lag")}},
                    status="published", classification="public_educational"))
    session.flush()

    known = {s.slug for s in session.scalars(select(m.Source))}
    for ct in CONTENT_TYPES.values():
        for rec in session.scalars(select(ct.model)):
            bad = [s for s in (rec.source_refs or []) if s not in known]
            if bad:
                report["warnings"].append(f"{ct.table}/{rec.slug}: unknown source slugs {bad} removed")
                rec.source_refs = [s for s in rec.source_refs if s in known]
            if not rec.source_refs:
                report["warnings"].append(f"{ct.table}/{rec.slug}: no source reference")


def seed_statistics(session: Session, report: dict) -> None:
    settings = get_settings()
    manual = settings.seeds_dir / "manual_observations.yaml"
    snaps: list[tuple[Snapshot, Path | None]] = []
    if manual.exists():
        for doc in yaml.safe_load(manual.read_text()):
            snaps.append((Snapshot(adapter="manual", **doc), manual))
    for p in sorted((settings.seeds_dir / "snapshots").glob("*/*.json")):
        snaps.append((Snapshot.read(p), p))
    for snap, path in snaps:
        if snap.adapter == "openalex":
            n = apply_openalex(session, snap)
            report["statistics"][f"openalex:{snap.version_label}"] = n
        if snap.adapter == "openalex" and not snap.records:
            _ensure_version(session, snap, path)
            continue
        v = load_snapshot(session, snap, publish=True, snapshot_path=path)
        report["statistics"][f"{snap.dataset}:{snap.version_label}"] = "already loaded" if v is None else v.row_count
        if v is not None and v.quality_report.get("rows_rejected"):
            report["warnings"].append(f"{snap.dataset}: {v.quality_report['rows_rejected']} rows rejected {v.quality_report['rejections']}")


def _ensure_version(session: Session, snap: Snapshot, path: Path | None) -> None:
    ds = session.scalar(select(m.Dataset).where(m.Dataset.slug == snap.dataset))
    if ds is None:
        return
    exists = session.scalar(select(m.DatasetVersion).where(m.DatasetVersion.dataset_id == ds.id, m.DatasetVersion.version_label == snap.version_label))
    if exists is None:
        root = get_settings().seeds_dir.parent.parent
        n = len(snap.extra.get("works") or [])
        session.add(m.DatasetVersion(dataset_id=ds.id, version_label=snap.version_label, retrieved_at=snap.retrieved_at, verified_at=snap.retrieved_at,
                                     source_url="\n".join(snap.source_urls), row_count=n, quality_report={"notes": snap.notes}, release_vintage=snap.release_vintage,
                                     snapshot_path=str(path.relative_to(root)) if path else None, status="published", classification="public_educational"))


def apply_openalex(session: Session, snap: Snapshot) -> int:
    n = 0
    for w in snap.extra.get("works") or []:
        if session.scalar(select(m.ResearchPublication).where(m.ResearchPublication.openalex_id == w["openalex_id"])) is None:
            session.add(m.ResearchPublication(**w, retrieved_at=snap.retrieved_at, status="published", classification="public_educational"))
            n += 1
    return n


def run_seed(session: Session) -> dict:
    report: dict = {"content": {}, "statistics": {}, "warnings": []}
    seed_core(session)
    seed_content(session, report)
    seed_statistics(session, report)
    # Reviewed corrections and retractions outlive a re-seed: the files are the baseline, the revision log is applied on top.
    report["revisions_reapplied"] = reapply_revisions(session, report["warnings"])
    kg = build_graph(session)
    report["graph"] = {"nodes": kg["nodes"], "edges": kg["edges"], "dangling_references": len(kg["dangling"])}
    report["warnings"].extend(f"graph: dropped {d}" for d in kg["dangling"])
    session.add(m.AuditLog(action="seed.run", detail={k: report[k] for k in ("content", "graph")}))
    return report
