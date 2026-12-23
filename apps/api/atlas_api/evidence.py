"""Versioned evidence bundle: reviewed public records with stable identifiers, for offline use by partner tools.

Nothing private can enter: records are read through the same public filter as every page, withdrawn records appear only
as an identifier and a date, and the result is checked for forbidden field names before it is returned.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from atlas_analytics import observations as obs
from sector_core import models as m
from sector_core.disclosure import find_forbidden, public_filter
from sector_core.registry import CONTENT_TYPES

SCHEMA_VERSION = "1.0.0"
SECTOR = "transportation-systems"
SKIP = ("assessment_templates",)


def _id(kind: str, *parts: str) -> str:
    return ":".join(("trn", kind, *(p.replace(":", ".") for p in parts)))


def evidence_kind(o: m.StatisticalObservation) -> str:
    """Projections and modeled estimates are never passed on as observations."""
    if o.quality_flag == "projection":
        return "projection"
    return "modeled_estimate" if o.quality_flag == "modeled estimate" else "observation"


def build_bundle(session: Session) -> dict[str, Any]:
    revisions = dict(session.execute(select(m.RecordRevision.record_key, func.max(m.RecordRevision.revision)).where(m.RecordRevision.status == "published").group_by(m.RecordRevision.record_key)).all())
    records: list[dict[str, Any]] = []
    withdrawn: list[dict[str, Any]] = []
    for ct in CONTENT_TYPES.values():
        if ct.table in SKIP:
            continue
        for rec in session.scalars(select(ct.model).where(public_filter(ct.model)).order_by(ct.model.slug)):
            key = f"{ct.prefix}:{rec.slug}"
            records.append({"id": _id(ct.prefix, rec.slug), "kind": "synthetic" if rec.classification == "synthetic" else "reference", "type": ct.table, "title": rec.name, "summary": rec.summary,
                            "category": rec.category, "source_ids": list(rec.source_refs or []), "review_date": rec.last_verified.isoformat() if rec.last_verified else None,
                            "revision": revisions.get(key, 0) + 1, "supersedes_revision": revisions.get(key) if key in revisions else None, "status": "published", "path": ct.route_for(rec)})
        withdrawn += [{"id": _id(ct.prefix, slug), "status": "withdrawn"} for slug in session.scalars(select(ct.model.slug).where(ct.model.status == "archived"))]

    regions = obs.region_names(session)
    chosen: dict[tuple, m.StatisticalObservation] = {}
    for o in obs.fetch(session):
        keep_history = o.region_code in ("US", "13") and o.period_type == "year"
        chosen[(o.metric.slug, o.entity_key, o.region_code, o.period if keep_history else "latest")] = o   # rows arrive oldest first
    previous = {v.id: v for v in session.scalars(select(m.DatasetVersion))}
    for o in chosen.values():
        v = o.dataset_version
        older = [x for x in previous.values() if x.dataset_id == v.dataset_id and x.id < v.id and x.status == "published"]
        records.append({"id": _id("measure", o.metric.slug, o.entity_key, o.region_code, o.period), "kind": evidence_kind(o), "type": "statistical_observation",
                        "title": o.metric.name, "entity_key": o.entity_key, "entity_label": o.entity_label, "region_code": o.region_code, "region_name": regions[o.region_code].name,
                        "period": o.period, "period_type": o.period_type, "value": o.value, "unit": o.unit, "suppression_status": o.suppression_status, "quality_flag": o.quality_flag,
                        "panel": o.metric.panel, "measure_type": o.metric.measure_type, "price_basis": o.metric.price_basis, "geographic_basis": o.metric.geographic_basis,
                        "source_ids": [o.source.slug], "dataset_id": v.dataset.slug, "dataset_version": v.version_label, "release_vintage": v.release_vintage,
                        "supersedes_dataset_version": older[-1].version_label if older else None,
                        "review_date": v.verified_at.isoformat() if v.verified_at else None, "status": "published"})
    used = {s for r in records for s in r["source_ids"]}
    sources = [{"id": s.slug, "name": s.name, "publisher": s.publisher, "url": s.url, "license": s.license} for s in session.scalars(select(m.Source).order_by(m.Source.slug)) if s.slug in used]
    body = {"schema_version": SCHEMA_VERSION, "sector": SECTOR, "publisher": "Applied Insight", "records": records, "withdrawn": withdrawn, "sources": sources,
            "notice": "Educational evidence. National and state aggregates only: no facilities, routes, carriers, shipments or people. A null value is missing, not zero; read suppression_status."}
    bad = find_forbidden(body)
    if bad:
        raise RuntimeError(f"export blocked: forbidden fields {bad[:3]}")
    body["checksum"] = hashlib.sha256(json.dumps(body, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    return body
