"""Accounts, private work, roles, corrections and dataset review."""
import json

import pytest
from conftest import MARKER, PASSWORD, register
from sqlalchemy import select

from sector_core import models as m
from sector_core.db import session_scope

V = "/api/v1"


@pytest.fixture()
def admin(app):
    c, h = register(app, "admin@atlas-tests.org")
    assert c.get(V + "/auth/me").json()["role"] == "administrator"
    return c, h


def staff(app, admin, email, role):
    c, h = register(app, email)
    uid = c.get(V + "/auth/me").json()["id"]
    assert admin[0].put(f"{V}/admin/users/{uid}/role", headers=admin[1], json={"role": role}).status_code == 200
    return c, h


def test_passwords_are_hashed_and_weak_passwords_rejected(app, client):
    assert client.post(V + "/auth/register", json={"email": "weak@atlas-tests.org", "password": "short", "purpose": "registered_learner"}).status_code == 422
    register(app, "hash@atlas-tests.org")
    with session_scope() as s:
        h = s.scalar(select(m.UserProfile.password_hash).where(m.UserProfile.email == "hash@atlas-tests.org"))
    assert PASSWORD not in h and h.startswith("scrypt")
    assert client.post(V + "/auth/login", json={"email": "hash@atlas-tests.org", "password": "wrong-password-000"}).status_code == 401


def test_self_registration_cannot_grant_elevated_roles(app, client):
    assert client.post(V + "/auth/register", json={"email": "sneaky@atlas-tests.org", "password": PASSWORD, "purpose": "administrator"}).status_code == 422
    c, _ = register(app, "learner@atlas-tests.org")
    assert c.get(V + "/auth/me").json()["role"] == "registered_learner"
    for path in ("/admin/review", "/admin/revisions", "/admin/audit", "/admin/users", "/admin/record?key=term:container"):
        assert c.get(V + path).status_code == 403, path
        assert client.get(V + path).status_code == 401, path


def test_logout_ends_the_session(app):
    c, h = register(app, "cookie@atlas-tests.org")
    c.post(V + "/auth/logout", headers=h)
    assert c.get(V + "/auth/me").json()["authenticated"] is False


def test_state_changes_require_the_csrf_token(app):
    c, h = register(app, "csrf@atlas-tests.org", "organization_assessment_user")
    body = {"title": "t", "responses": []}
    assert c.post(V + "/assessments", json=body).status_code == 403
    assert c.post(V + "/assessments", json=body, headers={"X-CSRF-Token": "forged"}).status_code == 403
    assert c.post(V + "/assessments", json=body, headers=h).status_code == 200


def test_private_assessments_stay_with_their_owner(app, client, admin):
    owner, oh = register(app, "owner@atlas-tests.org", "organization_assessment_user")
    other, xh = register(app, "other@atlas-tests.org", "organization_assessment_user")
    reviewer, vh = staff(app, admin, "reviewer-a@atlas-tests.org", "reviewer")
    learner, lh = register(app, "learner2@atlas-tests.org")
    key = client.get(V + "/assessment/template").json()["domains"][0]["practices"][0]["key"]
    made = owner.post(V + "/assessments", headers=oh, json={"title": f"Terminal review {MARKER}", "responses": [{"question_key": key, "level": 1, "note": f"gap {MARKER}"}]})
    assert made.status_code == 200, made.text
    aid = made.json()["id"]
    assert MARKER in owner.get(V + "/assessments").text and owner.get(f"{V}/assessments/{aid}").status_code == 200
    # a second user, a reviewer and even an administrator get "not found": owning the record is part of the query
    for c, h in ((other, xh), (reviewer, vh), admin):
        assert c.get(f"{V}/assessments/{aid}").status_code == 404
        assert c.put(f"{V}/assessments/{aid}", headers=h, json={"title": "x", "responses": []}).status_code == 404
        assert c.delete(f"{V}/assessments/{aid}", headers=h).status_code == 404
        assert MARKER not in c.get(V + "/assessments").text
    assert learner.post(V + "/assessments", headers=lh, json={"title": "x", "responses": []}).status_code == 403
    assert client.get(f"{V}/assessments/{aid}").status_code == 401
    for path in (f"/search?q={MARKER}", "/graph/export", "/evidence", "/data/registry", "/overview"):
        assert MARKER not in json.dumps({k: v for k, v in client.get(V + path).json().items() if k != "query"}), path
    q = f"What does the terminal review {MARKER} say?"
    assert MARKER not in client.post(V + "/assistant/ask", json={"question": q, "mode": "advanced"}).text.replace(q, "")
    assert MARKER not in admin[0].get(V + "/admin/audit?limit=200").text
    assert owner.delete(f"{V}/assessments/{aid}", headers=oh).status_code == 200
    with session_scope() as s:
        assert s.scalar(select(m.AssessmentResponse.id).where(m.AssessmentResponse.assessment_id == aid)) is None


def test_guest_scoring_is_not_stored(client):
    key = client.get(V + "/assessment/template").json()["domains"][0]["practices"][0]["key"]
    count = lambda: _count(m.PrivateAssessment)  # noqa: E731
    before = count()
    r = client.post(V + "/assessment/score", json={"responses": [{"question_key": key, "level": 3}]})
    assert r.status_code == 200 and r.json()["coverage"]["scored"] == 1 and r.json()["disclaimer"]
    assert client.post(V + "/assessment/score", json={"responses": [], "weights": {"x": 99}}).status_code == 422
    assert count() == before


def _count(model):
    with session_scope() as s:
        return s.query(model).count()


def test_shared_links_carry_public_pages_only(app, client):
    c, h = register(app, "share@atlas-tests.org")
    for bad in ("/assessment", "/admin", "/account", "/dispatch", "/lab", "/api/v1/admin/users", "https://evil.example/x", "//evil.example", "/modes/../admin", "javascript:alert(1)"):
        assert c.post(V + "/collections", headers=h, json={"title": "x", "items": [{"path": bad, "title": "bad"}]}).status_code == 422, bad
    paths = ["/modes/freight-rail", "/atlas?metric=establishments", "/sectors/transportation-systems/freight"]
    token = c.post(V + "/collections", headers=h, json={"title": "Rail brief", "items": [{"path": p, "title": p} for p in paths]}).json()["token"]
    public = client.get(f"{V}/collections/{token}")
    assert [i["path"] for i in public.json()["items"]] == paths and "share@atlas-tests.org" not in public.text and "user_id" not in public.text
    assert client.delete(f"{V}/collections/{token}").status_code == 401
    assert c.delete(f"{V}/collections/{token}", headers=h).status_code == 200
    assert client.get(f"{V}/collections/{token}").status_code == 404


def _publish(app, admin, body):
    """draft (contributor) -> validated -> reviewed (reviewer) -> approved -> published (administrator)."""
    con, ch = staff(app, admin, "contributor@atlas-tests.org", "research_contributor")
    rev, rh = staff(app, admin, "reviewer-b@atlas-tests.org", "reviewer")
    r = con.post(V + "/admin/revisions", headers=ch, json=body)
    assert r.status_code == 200, r.text
    url = f"{V}/admin/revisions/{r.json()['id']}/advance"
    go = lambda who, target: who[0].post(url, headers=who[1], json={"target": target}).status_code  # noqa: E731
    assert go(admin, "published") in (403, 409)                                # no step can be skipped
    assert go((con, ch), "validated") == 200
    assert go((con, ch), "reviewed") in (403, 409)                             # a contributor cannot review
    assert go((rev, rh), "reviewed") == 200
    assert go((rev, rh), "approved") == 200 or go(admin, "approved") == 200
    assert go((rev, rh), "published") in (403, 409)                            # a reviewer cannot publish
    assert go(admin, "published") == 200
    return r.json()["id"]


def test_correct_retract_and_restore_reach_every_public_surface(app, client, admin):
    key, path, old, new = "term:drayage", "/content/glossary_terms/drayage", None, "Zebrafinch wording: a short truck move that joins a container to a port or rail terminal."
    old = client.get(V + path).json()["summary"]
    share, sh = register(app, "sharer@atlas-tests.org")
    token = share.post(V + "/collections", headers=sh, json={"title": "Terms", "items": [{"path": "/encyclopedia/drayage", "title": "Drayage", "note": "PRIVATE-ISH NOTE"}]})
    route = client.get(V + "/search?q=drayage").json()["results"][0]["route"]
    if token.status_code != 200 or route != "/encyclopedia/drayage":
        token = share.post(V + "/collections", headers=sh, json={"title": "Terms", "items": [{"path": route, "title": "Drayage", "note": "PRIVATE-ISH NOTE"}]})
    token = token.json()["token"]

    _publish(app, admin, {"record_key": key, "action": "correct", "changes": {"summary": new}, "reason": "Clearer wording"})
    assert client.get(V + path).json()["summary"] == new
    assert any("Zebrafinch" in json.dumps(h) or h["route"] == route for h in client.get(V + "/search?q=zebrafinch").json()["results"])
    ev = {r["id"]: r for r in client.get(V + "/evidence").json()["records"]}["trn:term:drayage"]
    assert ev["summary"] == new and ev["revision"] == 2 and ev["supersedes_revision"] == 1
    a = client.post(V + "/assistant/ask", json={"question": "What is drayage?", "mode": "beginner"}).text
    assert "Zebrafinch" in a and old not in a

    _publish(app, admin, {"record_key": key, "action": "retract", "reason": "Withdrawn in a test"})
    gone = client.get(V + path)
    assert gone.status_code == 410 and "Zebrafinch" not in gone.text           # "withdrawn", and nothing else
    for p in ("/search?q=drayage", "/graph?limit=400", "/content/glossary_terms?limit=500"):
        assert "Zebrafinch" not in client.get(V + p).text and '"/encyclopedia/drayage"' not in client.get(V + p).text, p
    b = client.get(V + "/evidence").json()
    assert "trn:term:drayage" not in {r["id"] for r in b["records"]} and {"id": "trn:term:drayage", "status": "withdrawn"} in b["withdrawn"]
    assert "Zebrafinch" not in client.post(V + "/assistant/ask", json={"question": "What is drayage?", "mode": "beginner"}).text
    item = client.get(f"{V}/collections/{token}").json()["items"][0]
    assert item["withdrawn"] and item["note"] is None and "Drayage" not in item["title"]

    from atlas_api.seed import run_seed  # a later seed must not bring the record back
    with session_scope() as s:
        run_seed(s)
    assert client.get(V + path).status_code == 410
    _publish(app, admin, {"record_key": key, "action": "restore", "reason": "Back after the test"})
    _publish(app, admin, {"record_key": key, "action": "correct", "changes": {"summary": old}, "reason": "Original wording"})
    assert client.get(V + path).json()["summary"] == old
    log = admin[0].get(V + "/admin/audit?limit=200").text
    assert "revision.published" in log and "Zebrafinch" not in log             # the log names fields, not text


def test_corrections_cannot_add_fields_or_change_types(app, admin):
    for changes in ({"status": "published"}, {"details.new_key": "x"}, {"classification": "public"}, {}):
        r = admin[0].post(V + "/admin/revisions", headers=admin[1], json={"record_key": "term:container", "action": "correct", "changes": changes, "reason": "should fail"})
        assert r.status_code in (400, 409, 422), changes


def test_new_data_waits_for_an_administrator_and_can_be_rolled_back(app, client, admin):
    from atlas_ingestion.core import ObservationRecord, Snapshot, load_snapshot
    periods = lambda: {r["period"] for r in client.get(V + "/observations?metric=employment-monthly&entity=naics:484&limit=5000").json()["rows"]}  # noqa: E731
    before = periods()
    with session_scope() as s:
        base = s.scalar(select(m.DatasetVersion).join(m.Dataset).where(m.Dataset.slug == "bls-ces"))
        base_id, base_rows = base.id, base.row_count
        snap = Snapshot(dataset="bls-ces", adapter="ces", version_label="2099-01-01-test", retrieved_at="2099-01-01", source_urls=["https://example.test/x"],
                        records=[ObservationRecord(metric="employment-monthly", entity_type="industry", entity_key="naics:484", period="2099-01", period_type="month", value=999.0, unit="jobs")])
        assert load_snapshot(s, snap, publish=False).status == "validated"
        assert load_snapshot(s, snap, publish=False) is None                   # the same edition is never loaded twice
    assert periods() == before
    item = next(i for i in admin[0].get(V + "/admin/review").json()["items"] if i["state"] == "pending")
    rev, rh = staff(app, admin, "reviewer-c@atlas-tests.org", "reviewer")
    assert rev.post(f"{V}/admin/review/{item['id']}", headers=rh, json={"approve": True}).status_code == 403
    assert admin[0].post(f"{V}/admin/review/{item['id']}", headers=admin[1], json={"approve": True, "notes": "test"}).status_code == 200
    assert "2099-01" in periods()
    assert rev.post(V + "/admin/datasets/bls-ces/rollback", headers=rh, json={"reason": "not allowed"}).status_code == 403
    assert admin[0].post(V + "/admin/datasets/bls-ces/rollback", headers=admin[1], json={"reason": "test edition withdrawn"}).status_code == 200
    assert periods() == before
    with session_scope() as s:                                                 # history is kept: nothing was deleted
        assert s.query(m.StatisticalObservation).filter_by(dataset_version_id=base_id).count() == base_rows
        assert s.scalar(select(m.DatasetVersion.status).where(m.DatasetVersion.version_label == "2099-01-01-test")) == "archived"
    assert admin[0].post(V + "/admin/datasets/bls-ces/rollback", headers=admin[1], json={"reason": "nothing earlier"}).status_code in (400, 409)


def test_account_deletion_removes_personal_data(app):
    c, h = register(app, "gone@atlas-tests.org", "organization_assessment_user")
    c.post(V + "/assessments", headers=h, json={"title": "mine", "responses": []})
    token = c.post(V + "/collections", headers=h, json={"title": "x", "items": [{"path": "/modes/aviation", "title": "Aviation"}]}).json()["token"]
    assert c.delete(V + "/me", headers=h).status_code == 200
    with session_scope() as s:
        assert s.scalar(select(m.UserProfile).where(m.UserProfile.email == "gone@atlas-tests.org")) is None
        assert s.scalar(select(m.PrivateAssessment).where(m.PrivateAssessment.title == "mine")) is None
        assert s.scalar(select(m.SavedView).where(m.SavedView.token == token)) is None
