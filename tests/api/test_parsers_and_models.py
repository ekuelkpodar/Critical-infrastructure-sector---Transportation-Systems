"""Ingestion parsers against small invented payloads (no network), labs and self-assessment scoring."""
import pytest

from atlas_analytics.assessment import score
from atlas_ingestion import bls, bts, faf, fta
from atlas_ingestion.core import ObservationRecord, SchemaDrift, Snapshot, last_good, revision_diff
from atlas_simulation.models import MODELS, parameter_schema, run_model, sensitivity

QCEW = """area_fips,own_code,year,disclosure_code,annual_avg_estabs,annual_avg_emplvl,avg_annual_pay,annual_avg_wkly_wage
US000,5,2025,,100,2000,60000,1154
13000,5,2025,N,7,0,0,0
13000,3,2025,,7,90,50000,900
13121,5,2025,,3,40,50000,900
"""


def test_qcew_keeps_private_states_and_never_turns_withheld_into_zero():
    rows = bls.parse_qcew(QCEW, "484")
    ga = {r.metric: r for r in rows if r.region_code == "13"}
    assert ga["employment"].value is None and ga["employment"].suppression_status == "suppressed_by_source"
    assert ga["establishments"].value == 7
    assert {r.region_code for r in rows} == {"US", "13"}                       # the county row is dropped
    assert all(r.entity_key == "naics:484" for r in rows)


def test_qcew_schema_drift_stops_the_load():
    with pytest.raises(SchemaDrift):
        bls.parse_qcew(QCEW.replace("annual_avg_emplvl", "employment_level"), "484")


def test_ces_converts_thousands_and_skips_annual_averages():
    sid = next(iter(bls.CES))
    rows = bls.parse_ces({"Results": {"series": [{"seriesID": sid, "data": [
        {"year": "2026", "period": "M10", "value": "6612.4", "footnotes": [{"text": "Preliminary."}]}, {"year": "2026", "period": "M09", "value": "-", "footnotes": [{}]}, {"year": "2026", "period": "M13", "value": "1", "footnotes": []}]},
        {"seriesID": "UNKNOWN", "data": [{"year": "2026", "period": "M10", "value": "1", "footnotes": []}]}]}})
    assert [(r.period, r.value, r.suppression_status) for r in rows] == [("2026-09", None, "not_available"), ("2026-10", 6612400, "none")]
    assert rows[1].quality_flag == "Preliminary."


def _ntd(**kw):
    return {"report_year": "2025", "unlinked_passenger_trips": "100", "passenger_miles": "500", "vehicle_revenue_miles": "50", "vehicle_revenue_hours": "5", "total_operating_expenses": "900", "fare_revenues_earned": "90"} | kw


def test_transit_state_with_few_agencies_is_withheld_by_the_platform():
    rows, notes = fta.parse_annual([_ntd(mode="HR", mode_name="Heavy Rail")], [_ntd()], [_ntd(state="GA", agencies="9"), _ntd(state="DE", agencies="1"), _ntd(state="PR", agencies="4")], 3)
    de = [r for r in rows if r.region_code == "10"]
    assert de and all(r.value is None and r.suppression_status == "suppressed_by_platform" for r in de)
    assert next(r for r in rows if r.region_code == "13" and r.metric == "transit-boardings").value == 100
    assert "PR" in notes[0]                                                    # territories are explained, not dropped in silence
    with pytest.raises(SchemaDrift):
        fta.parse_annual([{"report_year": "2025"}], [_ntd()], [_ntd(state="GA", agencies="9")], 3)


def test_transit_monthly_total_is_the_sum_of_groups_and_unreported_months_are_absent():
    rows = fta.parse_monthly([{"date": "2026-01-01T00:00", "_3_mode": "Bus", "upt": "60"}, {"date": "2026-01-01T00:00", "_3_mode": "Rail", "upt": "40"}, {"date": "2026-02-01T00:00", "_3_mode": "Bus"}])
    assert {r.entity_key: r.value for r in rows} == {"ntdgroup:bus": 60, "ntdgroup:rail": 40, "ntdgroup:total": 100}


def test_bts_adapters_stop_on_missing_columns():
    for parse in (bts.parse_mts, bts.parse_tet):
        with pytest.raises(SchemaDrift):
            parse([{"date": "2026-01-01T00:00", "something_else": "1"}])


def _faf_lines(*rows):
    cols = sorted(faf.REQUIRED) + [f"{x}_{y}" for x in faf.MEASURES for y in faf.YEARS] + [f"{x}_{y}" for x in faf.PROJECTION for y in faf.PROJECTED]
    return [",".join(cols)] + [",".join(str(r.get(c, 0)) for c in cols) for r in rows]


def test_freight_origin_destination_rows_are_reduced_to_margins():
    base = {"dms_origst": "13", "dms_mode": "1", "sctg2": "7", "trade_type": "1", "dist_band": "2"}
    rows = faf.to_records(faf.aggregate(_faf_lines(base | {"dms_destst": "12", "tons_2024": "10"}, base | {"dms_destst": "47", "tons_2024": "5"}, base | {"dms_destst": "47", "tons_2030": "9"})))
    ga = [r for r in rows if r.region_code == "13"]
    assert [(r.metric, r.value) for r in ga] == [("freight-tons", 15)]
    assert not any("destination" in (r.coverage or "") or r.region_code in ("12", "47") for r in rows)
    assert {r.metric for r in rows if r.period == "2030"} == {"freight-tons-projected", "freight-value-projected"}          # projections never enter the observed series
    assert next(r for r in rows if r.period == "2024" and r.entity_key == "fafmode:truck").quality_flag == "modeled estimate"


def test_freight_schema_drift():
    with pytest.raises(SchemaDrift):
        faf.aggregate(["dms_origst,dms_mode", "13,1"])
    with pytest.raises(SchemaDrift):
        faf.aggregate(_faf_lines({"dms_origst": "13", "dms_destst": "12", "dms_mode": "9", "sctg2": "7", "trade_type": "1", "dist_band": "2"}))


def _snap(label, **values):
    return Snapshot(dataset="x", adapter="x", version_label=label, retrieved_at="2026-01-01", records=[
        ObservationRecord(metric="employment", entity_type="industry", entity_key="naics:484", period=p[1:], value=v, unit="jobs") for p, v in values.items()])


def test_revision_diff_names_added_changed_and_removed_cells():
    d = revision_diff(_snap("a", y2023=1, y2024=2), _snap("b", y2024=3, y2025=4))
    assert (d["added"], d["removed"], d["revised"]) == (1, 1, 1), d


def test_committed_snapshots_can_be_read_back():
    for ds in ("faf5-margins", "bls-qcew", "bls-ces", "bls-oews", "fta-ntd-annual", "fta-ntd-monthly", "bts-monthly"):
        path = last_good(ds)
        assert path is not None, ds
        snap = Snapshot.read(path)
        assert snap.records and snap.source_urls and all(u.startswith("https://") for u in snap.source_urls)


@pytest.mark.parametrize("slug", list(MODELS))
def test_labs_are_reproducible_synthetic_and_bounded(slug):
    a, b = run_model(slug, {}, 7), run_model(slug, {}, 7)
    assert a["chart"] == b["chart"] and a["table"] == b["table"] and all(x["ok"] for x in a["invariants"]) and a["headline"] == b["headline"]
    assert a["synthetic"] is True and a["seed"] == 7 and a["headline"]["label"]
    schema = parameter_schema(slug)
    assert schema and all(p["min"] <= p["default"] <= p["max"] for p in schema)
    with pytest.raises(ValueError):
        run_model(slug, {schema[0]["name"]: schema[0]["max"] * 1000 + 1e9}, 1)
    s = sensitivity(slug, {}, 3)
    assert s["rows"] and {r["parameter"] for r in s["rows"]} <= {p["name"] for p in schema if p["lever"]}


def test_lab_defaults_repeat_the_worked_examples():
    assert run_model("paperwork-continuity", {}, 1)["headline"]["value"] == 5
    assert {"intermodal-accounting", "empty-mile-economics", "paperwork-continuity", "passenger-counting"} == set(MODELS)


T = {"disclaimer": "educational", "domains": [{"key": "a", "name": "A", "first": True, "practices": [{"key": "a1", "text": "A1"}, {"key": "a2", "text": "A2"}]}, {"key": "b", "name": "B", "practices": [{"key": "b1", "text": "B1"}, {"key": "b2", "text": "B2"}]}]}


def test_the_five_answer_states_are_scored_differently():
    r = score(T, {"a1": {"level": 4, "state": "scored", "evidence_checked": True}, "a2": {"state": "absent"}, "b1": {"state": "unknown"}, "b2": {"state": "not_applicable"}, "ghost": {"level": 5}})
    a, b = r["domains"]
    assert a["score"] == 2 and a["coverage_percent"] == 100                    # absent counts as zero
    assert b["score"] is None and b["coverage_percent"] == 0 and b["applicable"] == 1   # unknown lowers coverage; not applicable leaves the total
    assert r["overall"] == 2 and r["coverage"]["percent"] == 67 and r["unscored_domains"] == ["B"]
    assert {x["practice"] for x in r["plan"]["30 days"]} == {"A2", "B1"}


def test_no_answers_means_no_score():
    r = score(T, {})
    assert r["overall"] is None and r["coverage"]["percent"] == 0 and not any(r["plan"].values())


def test_weights_change_the_total_only():
    ans = {"a1": {"level": 5}, "a2": {"level": 5}, "b1": {"level": 1}, "b2": {"level": 1}}
    assert score(T, ans)["overall"] == 3 and score(T, ans, {"a": 3, "b": 1})["overall"] == 4 and score(T, ans, {"b": 0})["overall"] == 5
