"""Contract tests for the partner files and the offline evidence consumer. No partner code or service is used."""
import csv
import io
import json
import re
import subprocess
import sys
from datetime import date

import pytest

from atlas_api.evidence import build_bundle
from atlas_api.partners import build_files
from sector_core.db import session_scope
from sector_core.disclosure import find_forbidden
from sector_core.settings import REPO_ROOT

FIX = REPO_ROOT / "integrations" / "fixtures"
SCRIPT = REPO_ROOT / "scripts" / "georgia_comparison.py"
UUID = re.compile(r"^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$")


@pytest.fixture(scope="module")
def files(seeded):
    with session_scope() as s:
        return build_files(s)


def test_committed_fixtures_match_the_published_records(files):
    for name, text in files.items():
        assert (FIX / name).read_text() == text, f"{name}: run `uv run atlas export-partners`"


def test_network_dynamics_edge_list_and_events(files):
    lines = [x for x in files["network-dynamics-engine/shipment-roles.edgelist"].splitlines() if not x.startswith("#")]
    assert all(len(x.split()) == 3 and int(x.split()[2]) > 0 for x in lines)
    rows = list(csv.DictReader(io.StringIO(files["network-dynamics-engine/shipment-events.csv"])))
    assert [int(r["time"]) for r in rows] == list(range(1, len(rows) + 1))
    assert rows[-1]["loaded_miles"] == "700" and rows[-1]["deliveries_counted"] == "1"         # the duplicate receipt is not a second delivery
    assert {r["role"] for r in rows} <= {w for x in lines for w in x.split()[:2]}


def test_market_analytics_series_and_observations(files):
    series = {r["key"]: r for r in csv.DictReader(io.StringIO(files["marketanalytics360/global_series.csv"]))}
    obs = list(csv.DictReader(io.StringIO(files["marketanalytics360/global_observations.csv"])))
    assert series and {r["key"] for r in obs} == set(series)
    assert {r["frequency"] for r in series.values()} <= {"monthly", "quarterly", "annual"} and {r["country_iso3"] for r in series.values()} == {"USA"}
    assert len({(r["key"], r["period_start"]) for r in obs}) == len(obs)
    assert all(date.fromisoformat(r["period_start"]).day == 1 and float(r["value"]) >= 0 for r in obs)
    assert all(r["status_code"] == "modeled" for r in obs if r["key"].startswith("freight") and r["period_start"] != "2017-01-01")


def test_aegis_requests_are_fictional_and_ask_for_approval_only(files):
    fields = {"title", "description", "approval_type", "agent_id", "agent_name", "action", "resource", "payload", "context", "risk_level", "risk_factors", "impact_scope", "ttl_seconds", "notification_channels", "metadata", "tags"}
    for r in json.loads(files["aegis-t2a/approval-requests.json"]):
        assert set(r) <= fields and UUID.match(r["agent_id"]) and r["approval_type"] == "action" and 60 <= r["ttl_seconds"] <= 86400
        assert r["payload"]["execute"] is False and r["context"]["synthetic"] is True and r["notification_channels"] == []
        assert not re.search(r"dispatch|driver|reroute|tender", r["action"])


def test_control_metadata_shape(files):
    d = json.loads(files["autonomous-cyber-defense/compliance-import.json"])
    refs = [c["control_ref"] for c in d["controls"]]
    assert set(d) == {"framework", "framework_version", "data_label", "note", "controls", "obligations"} and d["data_label"] in ("synthetic", "imported")
    assert len(refs) == len(set(refs)) >= 49 and all(set(c) == {"control_ref", "title", "description", "source_url", "owner"} for c in d["controls"])
    for o in d["obligations"]:
        assert o["kind"] in ("binding_law", "contract", "voluntary_framework", "internal_policy") and set(o["requires"]) <= set(refs)
    assert not any("proposal" in o["obligation_ref"] for o in d["obligations"])


def test_partner_files_hold_no_forbidden_fields_or_secrets(files):
    for name, text in files.items():
        if name.endswith(".json"):
            assert find_forbidden(json.loads(text)) == [], name
        assert not re.search(r"(?i)password\s*[=:]|api[_-]?key\s*[=:]|secret=|bearer ", text), name


@pytest.fixture()
def bundle(seeded, tmp_path):
    with session_scope() as s:
        b = build_bundle(s)
    p = tmp_path / "bundle.json"
    p.write_text(json.dumps(b, ensure_ascii=False))
    return p, b


def test_evidence_bundle_separates_kinds_and_explains_missing_values(bundle):
    _, b = bundle
    ids = [r["id"] for r in b["records"]]
    assert len(ids) == len(set(ids)) and b["schema_version"] == "1.0.0"
    known = {s["id"] for s in b["sources"]}
    for r in b["records"]:
        assert r["kind"] in ("reference", "synthetic", "observation", "modeled_estimate", "projection") and set(r["source_ids"]) <= known
        if r["type"] == "statistical_observation":
            assert (r["value"] is None) == (r["suppression_status"] != "none"), r["id"]
            assert r["dataset_version"] and r["unit"]
    assert all(r["kind"] == "projection" for r in b["records"] if r["id"].startswith("trn:measure:freight-tons-projected"))


def _run(path):
    # -I: isolated. An empty environment means no key, no proxy and no database setting can be used.
    return subprocess.run([sys.executable, "-I", str(SCRIPT), str(path)], capture_output=True, text=True, env={}, timeout=60)


def test_georgia_comparison_is_built_offline_without_a_key(bundle):
    r = _run(bundle[0])
    assert r.returncode == 0, r.stderr
    for text in ("476,176", "20,011,503", "82,124,261", "modeled estimate", "Sources"):
        assert text in r.stdout, text
    assert not re.search(r"\| Average annual pay .*%", r.stdout)               # an average has no "share of the nation"
    assert "import httpx" not in SCRIPT.read_text() and "urllib" not in SCRIPT.read_text()


def test_the_consumer_refuses_changed_or_foreign_files(bundle, tmp_path):
    _, b = bundle
    for change in ({"notice": "edited"}, {"sector": "chemical"}, {"schema_version": "9.0.0"}):
        p = tmp_path / "changed.json"
        p.write_text(json.dumps(b | change, ensure_ascii=False))
        assert _run(p).returncode != 0, change
