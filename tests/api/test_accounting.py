"""The arithmetic of the journeys and the dispatch workbench, checked against hand-calculated fixtures.

apps/web/src/__tests__/accounting.test.ts runs the browser version against the same file, so the two cannot drift apart.
"""
import json
from decimal import Decimal

import pytest

from atlas_simulation import accounting as acc
from sector_core.settings import REPO_ROOT

FIX = json.loads((REPO_ROOT / "data/synthetic/accounting_fixtures.json").read_text())


def same(got, want):
    return got is None if want is None else Decimal(str(got)) == Decimal(want)


@pytest.mark.parametrize("case", FIX["freight"], ids=lambda c: c["name"])
def test_freight_counts_cargo_once(case):
    r, e = acc.freight_activity(case["tons"], case["legs"]), case["expect"]
    assert (r["shipments"], r["loaded_legs"], r["modal_transfers"]) == (e["shipments"], e["loaded_legs"], e["modal_transfers"])
    for k in ("cargo_short_tons", "loaded_miles", "ton_miles"):
        assert same(r[k], e[k]), k
    for mode in ("truck", "rail"):
        if mode in e:
            assert same(r["ton_miles_by_mode"][mode], e[mode])


def test_follow_a_load_is_never_thirty_six_tons():
    r = acc.freight_activity(**{"short_tons": acc.FOLLOW_A_LOAD["tons"], "legs": acc.FOLLOW_A_LOAD["legs"]})
    assert r["cargo_short_tons"] == 12 and r["ton_miles"] == 8400


@pytest.mark.parametrize("case", FIX["dispatch"], ids=lambda c: c["name"])
def test_load_economics_is_exact(case):
    r = acc.load_economics(**case["input"])
    for k, want in case["expect"].items():
        assert (acc.cents(r[k]) if r[k] is not None else None) == want, (k, r[k])


@pytest.mark.parametrize("case", FIX["passenger"], ids=lambda c: c["name"])
def test_passenger_journeys_and_boardings_stay_apart(case):
    r = acc.passenger_activity(case["travelers"], case["legs"])
    for k, want in case["expect"].items():
        assert same(r[k], str(want)), k


def test_backlog_and_alternative_intake_leave_the_same_work():
    b, alt = FIX["backlog"], FIX["backlog"]["alternative"]
    r = acc.backlog_path(**b["input"])
    assert [d["pending"] for d in r["rows"]] == b["pending"] and r["recovery_days"] == b["recovery_days"]
    a = acc.backlog_path(**b["input"], accepted_per_day=alt["accepted_per_day"])
    end = next(d for d in a["rows"] if d["day"] == b["input"]["constrained_days"])
    assert (end["pending"], end["deferred"], end["pending"] + end["deferred"]) == (alt["pending_after"], alt["deferred_after"], alt["outstanding_after"])
    assert a["recovery_days"] == alt["recovery_days"]


def test_containers_and_emissions():
    for c in FIX["teu"]:
        r = acc.teu([tuple(b) for b in c["boxes"]])
        assert same(r["nominal_teu"], c["teu"]) and r["cargo_weight"] is None and r["boxes"] == c["count"]
    e = FIX["emissions"]
    assert same(acc.emission_intensity(e["kg_co2e"], e["ton_miles"], "short_ton_mile")["value"], e["expect"])
    assert acc.emission_intensity("240", "0", "short_ton_mile")["value"] is None
    with pytest.raises(acc.AccountingError):
        acc.emission_intensity("1", "1", "ton_and_passenger_mile")


def test_a_repeated_receipt_is_one_delivery_and_a_changed_one_is_a_conflict():
    a = {"ack_id": "ACK-1", "shipment_id": "S-1", "pieces": 24}
    r = acc.count_deliveries([a, dict(a), dict(a)])
    assert r["deliveries"] == 1 and r["duplicates_ignored"] == 2 and not r["conflicts"]
    r = acc.count_deliveries([a, a | {"pieces": 23}])
    assert r["deliveries"] == 1 and r["conflicts"]


def test_a_mismatch_goes_to_independent_review_and_moves_no_money():
    r = acc.reconcile_receipt("1750.00", "1800.00")
    assert r["status"] == "needs_independent_review" and r["difference"] == 50 and r["financial_change"] == 0
    assert acc.reconcile_receipt("1800", "1800.00")["status"] == "matched"


@pytest.mark.parametrize("bad", ["-1", "NaN", "Infinity", "abc", ""])
def test_bad_numbers_are_refused(bad):
    with pytest.raises((acc.AccountingError, ArithmeticError, ValueError)):
        acc.freight_activity(bad, [("truck", 1)])


def test_metric_conversion():
    assert round(acc.ton_miles_to_tonne_km(1), 3) == Decimal("1.460")
