"""Deterministic transport accounting: the single source of truth for every worked example in the Atlas.

Pure functions on fictional inputs. Money is exact decimal and is rounded only for display. The browser
mirrors these rules in apps/web/src/lib/accounting.ts; both are tested against
data/synthetic/accounting_fixtures.json so the two can never drift apart.
"""
from __future__ import annotations

from collections.abc import Iterable, Sequence
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

ZERO = Decimal(0)


class AccountingError(ValueError):
    """An input that cannot be accounted for (negative distance, float money, unknown unit...)."""


def dec(value: Any, name: str = "value", *, allow_negative: bool = False) -> Decimal:
    if value is None or value == "":
        raise AccountingError(f"{name} is missing")
    d = value if isinstance(value, Decimal) else Decimal(str(value))
    if not d.is_finite():
        raise AccountingError(f"{name} must be a finite number")
    if d < 0 and not allow_negative:
        raise AccountingError(f"{name} cannot be negative")
    return d


def cents(value: Decimal | None) -> str | None:
    """Display rounding, half up to the cent."""
    return None if value is None else str(value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


# --------------------------------------------------------------------------- freight activity
def freight_activity(short_tons: Any, legs: Sequence[tuple[str, Any]]) -> dict[str, Any]:
    """One shipment over one or more loaded legs. Cargo weight is counted once, however many legs it rides."""
    tons = dec(short_tons, "cargo weight")
    if not legs:
        raise AccountingError("a shipment needs at least one leg")
    out, by_mode, prev, transfers = [], {}, None, 0
    for i, (mode, miles) in enumerate(legs, start=1):
        mi = dec(miles, f"leg {i} distance")
        tm = tons * mi
        out.append({"leg": i, "mode": mode, "miles": mi, "ton_miles": tm})
        by_mode[mode] = by_mode.get(mode, ZERO) + tm
        if prev is not None and prev != mode:
            transfers += 1
        prev = mode
    total_miles = sum((x["miles"] for x in out), ZERO)
    total_tm = sum((x["ton_miles"] for x in out), ZERO)
    assert total_tm == tons * total_miles == sum(by_mode.values(), ZERO)
    return {"shipments": 1, "cargo_short_tons": tons, "loaded_legs": len(out), "modal_transfers": transfers, "loaded_miles": total_miles,
            "ton_miles": total_tm, "ton_miles_by_mode": by_mode, "legs": out}


def count_deliveries(acknowledgements: Iterable[dict[str, Any]]) -> dict[str, Any]:
    """Idempotent by acknowledgement id. A repeat is logged, never counted; a repeat whose content differs is a conflict."""
    seen: dict[str, dict] = {}
    duplicates, conflicts = 0, []
    for ack in acknowledgements:
        ref = ack["ack_id"]
        if ref not in seen:
            seen[ref] = dict(ack)
        elif seen[ref] == dict(ack):
            duplicates += 1
        else:
            conflicts.append({"ack_id": ref, "original": seen[ref], "later": dict(ack)})
    delivered = {a["shipment_id"] for a in seen.values()}
    return {"deliveries": len(delivered), "acknowledgements_received": len(seen) + duplicates + len(conflicts), "duplicates_ignored": duplicates, "conflicts": conflicts}


def reconcile_receipt(receipt_total: Any, invoice_total: Any) -> dict[str, Any]:
    """Compare two document totals. A mismatch opens an independent review and changes nothing by itself."""
    r, i = dec(receipt_total, "receipt total"), dec(invoice_total, "invoice total")
    if r == i:
        return {"status": "matched", "difference": ZERO, "versions": [r, i], "route_to": None, "financial_change": ZERO}
    return {"status": "needs_independent_review", "difference": i - r, "versions": [r, i], "route_to": "independent reviewer (fictional)",
            "financial_change": ZERO, "note": "Both versions are preserved. No payment, invoice or dispatch record is changed automatically."}


# --------------------------------------------------------------------------- dispatch economics
def load_economics(*, offered_revenue: Any, loaded_miles: Any, empty_miles: Any, variable_cost_per_mile: Any, fixed_allocation: Any,
                   fuel_surcharge: Any = 0, surcharge_included: bool = True, adjustment: Any = 0) -> dict[str, Any]:
    """Modeled result of one fictional load.

    `fuel_surcharge` is added only when the quoted amount does not already include it, so it is never counted twice.
    Missing costs stay missing: contribution and surplus are then undefined rather than flattering.
    """
    loaded, empty = dec(loaded_miles, "loaded miles"), dec(empty_miles, "empty miles")
    quoted, fsc = dec(offered_revenue, "offered revenue"), dec(fuel_surcharge or 0, "fuel surcharge")
    adj = dec(adjustment or 0, "adjustment", allow_negative=True)
    if surcharge_included and fsc > quoted:
        raise AccountingError("an included surcharge cannot exceed the quoted amount")
    revenue = quoted + (ZERO if surcharge_included else fsc) + adj
    total = loaded + empty
    missing = [n for n, v in (("variable cost per mile", variable_cost_per_mile), ("allocated fixed cost", fixed_allocation)) if v is None or v == ""]
    var_rate = None if "variable cost per mile" in missing else dec(variable_cost_per_mile, "variable cost per mile")
    fixed = None if "allocated fixed cost" in missing else dec(fixed_allocation, "allocated fixed cost")
    variable = None if var_rate is None else var_rate * total
    contribution = None if variable is None else revenue - variable
    cost = None if variable is None or fixed is None else variable + fixed
    return {
        "revenue": revenue, "linehaul": quoted - fsc if surcharge_included else quoted, "fuel_surcharge": fsc, "adjustment": adj,
        "loaded_miles": loaded, "empty_miles": empty, "total_miles": total,
        "revenue_per_loaded_mile": revenue / loaded if loaded else None,
        "revenue_per_total_mile": revenue / total if total else None,
        "empty_share_percent": empty / total * 100 if total else None,
        "variable_cost": variable, "fixed_allocation": fixed, "total_cost": cost,
        "contribution": contribution, "surplus": None if cost is None else revenue - cost,
        "missing": missing,
        "undefined": [n for n, bad in (("revenue per loaded mile (no loaded miles)", not loaded), ("per-total-mile measures (no miles at all)", not total)) if bad],
    }


# --------------------------------------------------------------------------- passenger counting
def passenger_activity(travelers: int, legs: Sequence[tuple[str, Any]]) -> dict[str, Any]:
    if int(travelers) != travelers or travelers < 0:
        raise AccountingError("travelers must be a whole number")
    if not legs:
        raise AccountingError("a journey needs at least one leg")
    miles = [(mode, dec(mi, "leg distance")) for mode, mi in legs]
    per = sum((mi for _, mi in miles), ZERO)
    by_mode: dict[str, dict] = {}
    for mode, mi in miles:
        e = by_mode.setdefault(mode, {"boardings": 0, "passenger_miles": ZERO})
        e["boardings"] += travelers
        e["passenger_miles"] += travelers * mi
    return {"travelers": travelers, "linked_journeys": travelers, "unlinked_trips": travelers * len(miles), "transfers_per_journey": len(miles) - 1,
            "transfers": travelers * (len(miles) - 1), "miles_per_journey": per, "passenger_miles": travelers * per, "by_mode": by_mode}


# --------------------------------------------------------------------------- continuity backlog
def backlog_path(*, initial: int, arrivals: int, constrained_capacity: int, constrained_days: int, recovery_capacity: int,
                 accepted_per_day: int | None = None, max_recovery_days: int = 60) -> dict[str, Any]:
    """Day-by-day pending records. Deferred requests are outstanding work: visible, and never counted as completed.

    With an alternative intake channel (`accepted_per_day`), only that many arrivals enter the queue on each constrained
    day; the rest are deferred and brought back, oldest first, once review capacity recovers.
    """
    pending, deferred, completed, arrived = initial, 0, 0, 0
    rows = [{"day": 0, "phase": "start", "arrivals": 0, "accepted": 0, "newly_deferred": 0, "completed": 0, "pending": pending, "deferred": 0, "outstanding": pending}]

    def step(day: int, phase: str, capacity: int, accept: int) -> None:
        nonlocal pending, deferred, completed, arrived
        newly_deferred = arrivals - accept
        arrived += arrivals
        if phase == "recovery":
            pending, back = pending + accept + deferred, deferred
            deferred = 0
        else:
            pending, back = pending + accept, 0
            deferred += newly_deferred
        done = min(capacity, pending)
        pending -= done
        completed += done
        rows.append({"day": day, "phase": phase, "arrivals": arrivals, "accepted": accept, "newly_deferred": newly_deferred, "returned_from_deferral": back,
                     "completed": done, "pending": pending, "deferred": deferred, "outstanding": pending + deferred})

    accept = arrivals if accepted_per_day is None else min(accepted_per_day, arrivals)
    for d in range(1, constrained_days + 1):
        step(d, "constrained", constrained_capacity, accept)
    after_constraint = dict(rows[-1])
    clear = 0 if rows[-1]["outstanding"] == 0 else None
    for k in range(1, max_recovery_days + 1):
        if clear is not None:
            break
        step(constrained_days + k, "recovery", recovery_capacity, arrivals)
        if rows[-1]["outstanding"] == 0:
            clear = k
        elif recovery_capacity <= arrivals and k >= 10:
            break  # capacity never exceeds arrivals: the backlog cannot clear
    assert initial + arrived == completed + pending + deferred
    return {"rows": rows, "pending_after_constraint": after_constraint["pending"], "deferred_after_constraint": after_constraint["deferred"],
            "outstanding_after_constraint": after_constraint["outstanding"], "recovery_days": clear, "completed": completed, "arrived": arrived}


# --------------------------------------------------------------------------- units
def teu(boxes: Iterable[tuple[int, int]]) -> dict[str, Any]:
    """Nominal TEU from (nominal length in feet, count). TEU is a slot measure: it says nothing about weight."""
    per = {20: Decimal(1), 40: Decimal(2)}
    total, count = ZERO, 0
    for length, n in boxes:
        if length not in per:
            raise AccountingError(f"no nominal TEU factor defined here for a {length}-foot box")
        total += per[length] * n
        count += n
    return {"boxes": count, "nominal_teu": total, "cargo_weight": None, "cargo_weight_note": "Cannot be derived from TEU or box counts."}


def emission_intensity(kg_co2e: Any, activity: Any, activity_unit: str) -> dict[str, Any]:
    if activity_unit not in ("short_ton_mile", "passenger_mile"):
        raise AccountingError("activity must be short ton-miles or passenger-miles; they are never combined")
    kg, act = dec(kg_co2e, "emissions"), dec(activity, "activity")
    return {"value": kg / act if act else None, "unit": f"kg CO2e per {activity_unit.replace('_', ' ')}", "classification": "synthetic",
            "note": "Illustrative arithmetic only. This is not a published factor for any mode."}


SHORT_TON_KG = Decimal("907.18474")   # exact by definition of the pound
MILE_KM = Decimal("1.609344")         # exact by definition


def ton_miles_to_tonne_km(ton_miles: Any) -> Decimal:
    return dec(ton_miles, "ton-miles") * SHORT_TON_KG / 1000 * MILE_KM


FOLLOW_A_LOAD = {"tons": 12, "legs": [("truck", 40), ("rail", 600), ("truck", 60)]}
LOAD_A = dict(offered_revenue="1800", loaded_miles=600, empty_miles=100, variable_cost_per_mile="1.50", fixed_allocation="200")
LOAD_B = dict(offered_revenue="1700", loaded_miles=600, empty_miles=20, variable_cost_per_mile="1.50", fixed_allocation="200")
BUS_RAIL = [("bus", 3), ("rail", 7)]
