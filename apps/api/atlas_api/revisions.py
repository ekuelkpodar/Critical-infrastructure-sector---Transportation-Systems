"""Corrections and retractions of published records.

Reference content is rebuilt from files on every seed, so an editorial decision made in the app is stored in
`record_revisions` and re-applied afterwards. A revision moves draft -> validated -> reviewed -> approved -> published
with the same role rules as every other record. Publishing one also clears what was derived from the old text: the
graph is rebuilt and the search index (which the assistant and the export read through) is invalidated.
"""
from __future__ import annotations

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from atlas_kg.build import build_graph
from sector_core import models as m
from sector_core.publication import has_role, transition, utcnow
from sector_core.registry import PREFIX_TO_TYPE

EDITABLE = ("name", "summary", "last_verified")   # plus any existing key inside `details`
MAX_TEXT = 6000


class RevisionError(ValueError):
    pass


def find_record(session: Session, record_key: str):
    prefix, _, slug = record_key.partition(":")
    ct = PREFIX_TO_TYPE.get(prefix)
    rec = session.scalar(select(ct.model).where(ct.model.slug == slug)) if ct else None
    if rec is None:
        raise RevisionError("no such record")
    return ct, rec


def _check_changes(rec: Any, changes: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in changes.items():
        if k.startswith("details."):
            key = k.split(".", 1)[1]
            if key not in (rec.details or {}):
                raise RevisionError(f"{k} is not a field of this record")
            if type(v) is not type(rec.details[key]) or (isinstance(v, list) and not all(isinstance(x, str) for x in v)):
                raise RevisionError(f"{k} must keep its type")
        elif k not in EDITABLE or not isinstance(v, str) or not v.strip():
            raise RevisionError(f"{k} cannot be edited here")
        if len(str(v)) > MAX_TEXT:
            raise RevisionError(f"{k} is too long")
        out[k] = v
    return out


def _audit(session: Session, action: str, rev: m.RecordRevision, actor_id: int | None, role: str) -> None:
    """Who, when, what and why. Field names only: the text itself stays in the revision."""
    session.add(m.AuditLog(action=action, actor_id=actor_id, actor_role=role, target=rev.record_key,
                           detail={"revision": rev.revision, "kind": rev.action, "status": rev.status, "reason": rev.reason, "fields": sorted(rev.changes or {})}))


def stage(session: Session, record_key: str, action: str, changes: dict[str, Any], reason: str, actor_id: int | None, role: str) -> m.RecordRevision:
    if action not in ("correct", "retract", "restore"):
        raise RevisionError("unknown action")
    if not has_role(role, "research_contributor") and not has_role(role, "reviewer"):
        raise RevisionError("this role may not stage changes")
    if len(reason.strip()) < 5:
        raise RevisionError("give a reason")
    _, rec = find_record(session, record_key)
    changes = _check_changes(rec, changes) if action == "correct" else {}
    if action == "correct" and not changes:
        raise RevisionError("a correction needs at least one changed field")
    if action == "retract" and rec.status == "archived":
        raise RevisionError("the record is already retracted")
    if action == "restore" and rec.status != "archived":
        raise RevisionError("only a retracted record can be restored")
    n = (session.scalar(select(func.max(m.RecordRevision.revision)).where(m.RecordRevision.record_key == record_key)) or 0) + 1
    rev = m.RecordRevision(record_key=record_key, revision=n, action=action, status="draft", changes=changes, reason=reason.strip()[:1000], actor_id=actor_id, actor_role=role, at=utcnow())
    session.add(rev)
    session.flush()
    _audit(session, "revision.stage", rev, actor_id, role)
    return rev


def _apply(rec: Any, rev: m.RecordRevision) -> None:
    if rev.action == "retract":
        rec.status = "archived"
    elif rev.action == "restore":
        rec.status = "published"
    else:
        details = dict(rec.details or {})
        for k, v in (rev.changes or {}).items():
            if k.startswith("details."):
                if k.split(".", 1)[1] in details:
                    details[k.split(".", 1)[1]] = v
            elif k == "last_verified":
                from datetime import date
                rec.last_verified = date.fromisoformat(v)
            else:
                setattr(rec, k, v)
        rec.details = details


def advance(session: Session, revision_id: int, target: str, actor_id: int | None, role: str, note: str | None = None) -> m.RecordRevision:
    """Move one step through the workflow. Reaching `published` changes what the public sees."""
    rev = session.get(m.RecordRevision, revision_id)
    if rev is None:
        raise RevisionError("no such revision")
    if target == "published":
        newer = session.scalar(select(m.RecordRevision.id).where(m.RecordRevision.record_key == rev.record_key, m.RecordRevision.status == "published", m.RecordRevision.revision > rev.revision))
        if newer:
            raise RevisionError("a later revision of this record is already published; stage the change again")
    transition(rev, target, role)
    _, rec = find_record(session, rev.record_key)
    if target == "published":
        _apply(rec, rev)
        session.flush()
        build_graph(session)
    session.add(m.AuditLog(action=f"revision.{target}", actor_id=actor_id, actor_role=role, target=rev.record_key,
                           detail={"revision": rev.revision, "kind": rev.action, "status": target, "reason": note or rev.reason, "fields": sorted(rev.changes or {})}))
    return rev


def reapply_revisions(session: Session, warnings: list[str]) -> int:
    n = 0
    for rev in session.scalars(select(m.RecordRevision).where(m.RecordRevision.status == "published").order_by(m.RecordRevision.record_key, m.RecordRevision.revision)):
        try:
            _, rec = find_record(session, rev.record_key)
        except RevisionError:
            warnings.append(f"revision {rev.revision} of {rev.record_key}: the record is no longer in the seed files")
            continue
        _apply(rec, rev)
        n += 1
    session.flush()
    return n


def rollback_dataset(session: Session, dataset_slug: str, reason: str, actor_id: int | None, role: str) -> dict[str, Any]:
    """Withdraw the live version of a dataset so that the previous published version is served again. Nothing is deleted."""
    if not has_role(role, "administrator"):
        raise RevisionError("only an administrator can roll back a dataset")
    ds = session.scalar(select(m.Dataset).where(m.Dataset.slug == dataset_slug))
    if ds is None:
        raise RevisionError("no such dataset")
    live = list(session.scalars(select(m.DatasetVersion).where(m.DatasetVersion.dataset_id == ds.id, m.DatasetVersion.status == "published")
                                .order_by(m.DatasetVersion.retrieved_at.desc(), m.DatasetVersion.id.desc())))
    if len(live) < 2:
        raise RevisionError("there is no earlier published version to fall back to")
    bad, good = live[0], live[1]
    transition(bad, "archived", role)
    for o in session.scalars(select(m.StatisticalObservation).where(m.StatisticalObservation.dataset_version_id == bad.id)):
        o.status = "archived"
    session.add(m.AuditLog(action="dataset.rollback", actor_id=actor_id, actor_role=role, target=f"dataset:{dataset_slug}",
                           detail={"withdrawn": bad.version_label, "now_live": good.version_label, "reason": reason}))
    return {"withdrawn": bad.version_label, "now_live": good.version_label}
