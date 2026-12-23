"""Fixture files in the input formats of four partner repositories. Files only: this module makes no network call.

The formats were read from the partner repositories at the commits listed in integrations/README.md. Role, event and
approval examples are fictional. Freight, fuel and control records come from published Atlas records.
"""
from __future__ import annotations

import csv
import io
import json
import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from atlas_analytics import observations as obs
from sector_core import models as m
from sector_core.disclosure import public_filter

# source, target, number of documents that pass between them in the fictional shipment
ROLE_EDGES = (("shipper", "broker", 1), ("broker", "dispatcher", 2), ("dispatcher", "carrier", 1), ("carrier", "receiving_clerk", 1),
              ("receiving_clerk", "billing_reviewer", 1), ("carrier", "billing_reviewer", 1), ("billing_reviewer", "shipper", 1))
# step, event, acting role, loaded miles so far, deliveries counted so far
EVENTS = ((1, "order", "shipper", 0, 0), (2, "booking", "broker", 0, 0), (3, "truck_leg_done", "carrier", 40, 0), (4, "transfer_to_rail", "carrier", 40, 0),
          (5, "rail_leg_done", "carrier", 640, 0), (6, "transfer_to_truck", "carrier", 640, 0), (7, "truck_leg_done", "carrier", 700, 0),
          (8, "receipt", "receiving_clerk", 700, 1), (9, "duplicate_receipt", "receiving_clerk", 700, 1), (10, "invoice", "carrier", 700, 1),
          (11, "totals_reviewed", "billing_reviewer", 700, 1))
SERIES = (("freight-tons", "fafmode:", "annual"), ("freight-ton-miles", "fafmode:", "annual"), ("diesel-price", "", "monthly"), ("gasoline-price", "", "monthly"))
DATASET = "applied-insight-transportation"
NAMESPACE = uuid.UUID("6f1c0b52-6a0e-5c0d-9c56-0f3f6f0f1500")   # fixed, so that the fictional identifiers never change


def _csv(header: tuple[str, ...], rows: list[tuple]) -> str:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(header)
    w.writerows(rows)
    return buf.getvalue()


def _json(value: Any) -> str:
    return json.dumps(value, indent=1, ensure_ascii=False) + "\n"


def network_dynamics() -> dict[str, str]:
    edges = "# Synthetic teaching example. Roles, not companies. Weight = documents passed.\n" + "".join(f"{a} {b} {w}\n" for a, b, w in ROLE_EDGES)
    return {"network-dynamics-engine/shipment-roles.edgelist": edges,
            "network-dynamics-engine/shipment-events.csv": _csv(("time", "event", "role", "loaded_miles", "deliveries_counted"), list(EVENTS))}


def market_analytics(session: Session) -> dict[str, str]:
    series, points = {}, []
    for o in obs.fetch(session):
        spec = next((s for s in SERIES if s[0] == o.metric.slug and o.entity_key.startswith(s[1])), None)
        if spec is None or o.region_code != "US" or o.value is None:
            continue   # a missing value is left out, never written as zero
        key = f"{o.metric.slug}:{o.entity_key}"
        series[key] = (DATASET, key, f"{o.metric.name}: {o.entity_label or o.entity_key}", o.metric.slug.replace("-", "_"), o.unit, spec[2], "United States", "USA", "")
        start = f"{o.period}-01" if spec[2] == "monthly" else f"{o.period}-01-01"
        points.append((DATASET, key, start, repr(o.value), "modeled" if o.quality_flag == "modeled estimate" else ""))
    return {"marketanalytics360/global_series.csv": _csv(("dataset_id", "key", "name", "measure", "unit", "frequency", "geography", "country_iso3", "isic_code"), [series[k] for k in sorted(series)]),
            "marketanalytics360/global_observations.csv": _csv(("dataset_id", "key", "period_start", "value", "status_code"), sorted(points))}


def approval_examples() -> dict[str, str]:
    agent = str(uuid.uuid5(NAMESPACE, "example-assistant"))
    rows = (
        ("Review a receipt and invoice that disagree", "review_document_difference", "document:FICTIONAL-SHIPMENT-1", {"receipt_total": "1750.00", "invoice_total": "1800.00", "currency": "USD"},
         ["financial_record"], "One fictional invoice. No amount changes until a person decides."),
        ("Publish a corrected glossary entry", "publish_revision", "record:FICTIONAL-GLOSSARY-ENTRY", {"field": "summary", "revision": 2}, ["public_content"], "One fictional public page."),
        ("Move a paper backlog into the records system", "enter_paper_records", "queue:FICTIONAL-BACKLOG", {"forms": 60}, ["record_integrity"], "Sixty fictional paper forms, checked against their numbers."),
    )
    out = [{"title": title, "description": f"Fictional administrative example. {impact}", "approval_type": "action", "agent_id": agent, "agent_name": "example-assistant (fictional)", "action": action,
            "resource": resource, "payload": payload | {"execute": False}, "context": {"synthetic": True, "decision": "a named person must approve"}, "risk_level": "low", "risk_factors": risk,
            "impact_scope": impact, "ttl_seconds": 86400, "notification_channels": [], "metadata": {"source": DATASET, "synthetic": True}, "tags": ["synthetic", "approval-only", "administrative"]}
           for title, action, resource, payload, risk, impact in rows]
    return {"aegis-t2a/approval-requests.json": _json(out)}


def control_metadata(session: Session) -> dict[str, str]:
    source = {s.slug: s.url for s in session.scalars(select(m.Source))}
    controls = list(session.scalars(select(m.SecurityControl).where(public_filter(m.SecurityControl)).order_by(m.SecurityControl.slug)))
    known = {c.slug for c in controls}

    def url(refs: list[str] | None) -> str | None:
        return next((source[r] for r in refs or [] if source.get(r)), None)

    kinds = {"Binding": "binding_law", "Guidance": "voluntary_framework"}   # proposed and superseded documents oblige nobody and are left out
    docs = [d for d in session.scalars(select(m.RegulatoryDocument).where(public_filter(m.RegulatoryDocument)).order_by(m.RegulatoryDocument.slug)) if d.legal_status in kinds]
    out = {"framework": "Applied Insight transportation readiness controls", "framework_version": max(c.last_verified for c in controls).isoformat(), "data_label": "imported",
           "note": "Educational control descriptions arranged by NIST CSF 2.0 function. Not a published standard and not a statement that anyone complies. Rules are listed for reading; check whether they apply to you.",
           "controls": [{"control_ref": c.slug, "title": c.name, "description": c.summary, "source_url": url(c.source_refs), "owner": (c.details or {}).get("owner")} for c in controls],
           "obligations": [{"obligation_ref": d.slug, "obligation_version": d.last_verified.isoformat(), "title": d.name, "kind": kinds[d.legal_status], "jurisdiction": "United States", "source_url": url(d.source_refs),
                            "scope": (d.details or {}).get("who_should_check"), "requires": [c for c in (d.details or {}).get("relevant_controls") or [] if c in known]} for d in docs]}
    return {"autonomous-cyber-defense/compliance-import.json": _json(out)}


def build_files(session: Session) -> dict[str, str]:
    return network_dynamics() | market_analytics(session) | approval_examples() | control_metadata(session)
