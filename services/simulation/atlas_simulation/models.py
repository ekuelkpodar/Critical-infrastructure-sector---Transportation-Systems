"""Four synthetic teaching labs built on the deterministic accounting functions.

Every lab runs on fictional quantities, shows a deterministic baseline and comparison first, and reports the
invariants it checked. Two labs offer optional seeded trials: these vary fictional inputs and do not validate
the model. Nothing here refers to a real carrier, agency, site or route.
"""
from __future__ import annotations

from decimal import Decimal
from typing import Any

import numpy as np
from pydantic import BaseModel, Field, model_validator

from . import accounting as acc


def _f(v: Any, digits: int = 4) -> float | None:
    return None if v is None else round(float(v), digits)


def _table(columns: list[tuple[str, str]], rows: list[dict]) -> dict[str, Any]:
    return {"columns": [{"key": k, "label": v} for k, v in columns], "rows": rows}


def _chart(kind: str, x_label: str, y_label: str, x: list, series: list[tuple[str, list]]) -> dict[str, Any]:
    return {"kind": kind, "x_label": x_label, "y_label": y_label, "x": x, "series": [{"name": n, "data": d} for n, d in series]}


def _check(name: str, ok: bool) -> dict[str, Any]:
    return {"name": name, "ok": bool(ok)}


def _curve(lo: float, hi: float, points: int = 9) -> list[float]:
    return [round(float(v), 2) for v in np.linspace(lo, hi, points)]


# --------------------------------------------------------------------------- 1. intermodal accounting
class IntermodalParams(BaseModel):
    cargo_tons: float = Field(12, ge=0.5, le=100, title="Cargo weight (short tons)")
    first_truck_miles: float = Field(40, ge=0, le=500, title="First truck leg (miles)")
    rail_miles: float = Field(600, ge=0, le=3000, title="Rail leg (miles)")
    last_truck_miles: float = Field(60, ge=0, le=500, title="Final truck leg (miles)")
    rail_change_miles: float = Field(10, ge=-500, le=500, title="Comparison: change to the rail leg (miles)")

    @model_validator(mode="after")
    def _not_negative(self) -> IntermodalParams:
        if self.rail_miles + self.rail_change_miles < 0:
            raise ValueError("The change would make the rail leg shorter than zero miles")
        return self


def intermodal(p: IntermodalParams, seed: int) -> dict[str, Any]:
    def run(change: float) -> dict:
        return acc.freight_activity(p.cargo_tons, [("truck", p.first_truck_miles), ("rail", Decimal(str(p.rail_miles)) + Decimal(str(change))), ("truck", p.last_truck_miles)])
    base, comp = run(0), run(p.rail_change_miles)
    delta = comp["ton_miles"] - base["ton_miles"]
    xs = _curve(max(-p.rail_miles, -100), 100)
    row = lambda label, a: {"case": label, "shipments": 1, "cargo": _f(a["cargo_short_tons"]), "legs": a["loaded_legs"], "transfers": a["modal_transfers"],  # noqa: E731
                            "miles": _f(a["loaded_miles"]), "truck": _f(a["ton_miles_by_mode"].get("truck", 0)), "rail": _f(a["ton_miles_by_mode"].get("rail", 0)), "total": _f(a["ton_miles"])}
    return {
        "headline": {"label": "Change in activity", "value": _f(delta), "unit": "short ton-miles"},
        "plain": f"The cargo weighs {p.cargo_tons:g} short tons before, during and after every leg. Moving the rail leg by {p.rail_change_miles:g} miles changes activity by {float(delta):,.0f} ton-miles.",
        "table": _table([("case", "Case"), ("shipments", "Shipments"), ("cargo", "Cargo (short tons)"), ("legs", "Loaded legs"), ("transfers", "Modal transfers"),
                         ("miles", "Loaded miles"), ("truck", "Truck ton-miles"), ("rail", "Rail ton-miles"), ("total", "Total ton-miles")],
                        [row("Baseline", base), row("Comparison", comp)]),
        "chart": _chart("line", "Change to the rail leg (miles)", "Change in ton-miles", xs, [("Change in ton-miles", [_f(run(x)["ton_miles"] - base["ton_miles"]) for x in xs])]),
        "invariants": [_check("Unique cargo weight is identical in both cases", base["cargo_short_tons"] == comp["cargo_short_tons"]),
                       _check("Truck and rail ton-miles add up to the total", sum(comp["ton_miles_by_mode"].values()) == comp["ton_miles"]),
                       _check("Change in activity equals cargo weight times change in distance", delta == Decimal(str(p.cargo_tons)) * Decimal(str(p.rail_change_miles)))],
    }


# --------------------------------------------------------------------------- 2. empty-mile economics
class EmptyMileParams(BaseModel):
    a_revenue: float = Field(1800, ge=0, le=20000, title="Load A: all-in offer ($)")
    a_loaded: float = Field(600, ge=0, le=3000, title="Load A: loaded miles")
    a_empty: float = Field(100, ge=0, le=1000, title="Load A: empty miles")
    b_revenue: float = Field(1700, ge=0, le=20000, title="Load B: all-in offer ($)")
    b_loaded: float = Field(600, ge=0, le=3000, title="Load B: loaded miles")
    b_empty: float = Field(20, ge=0, le=1000, title="Load B: empty miles")
    variable_cost: float = Field(1.5, ge=0, le=10, title="Variable cost per total mile ($)")
    fixed_cost: float = Field(200, ge=0, le=5000, title="Allocated fixed cost per load ($)")
    trials: int = Field(0, ge=0, le=2000, title="Optional seeded trials (0 = off)")
    empty_variation: float = Field(0.25, ge=0, le=0.9, title="Trials only: spread of empty miles (share)")


def empty_miles(p: EmptyMileParams, seed: int) -> dict[str, Any]:
    def run(rev: Any, loaded: Any, empty: Any) -> dict:
        return acc.load_economics(offered_revenue=rev, loaded_miles=loaded, empty_miles=empty, variable_cost_per_mile=p.variable_cost, fixed_allocation=p.fixed_cost)
    a, b = run(p.a_revenue, p.a_loaded, p.a_empty), run(p.b_revenue, p.b_loaded, p.b_empty)
    diff = b["surplus"] - a["surplus"]
    xs = _curve(0, max(200, p.a_empty * 1.5, p.b_empty * 1.5))
    row = lambda label, r: {"case": label, "revenue": acc.cents(r["revenue"]), "loaded": _f(r["loaded_miles"]), "empty": _f(r["empty_miles"]),  # noqa: E731
                            "per_loaded": acc.cents(r["revenue_per_loaded_mile"]), "per_total": acc.cents(r["revenue_per_total_mile"]), "empty_share": _f(r["empty_share_percent"], 2),
                            "variable": acc.cents(r["variable_cost"]), "contribution": acc.cents(r["contribution"]), "total_cost": acc.cents(r["total_cost"]), "surplus": acc.cents(r["surplus"])}
    out: dict[str, Any] = {
        "headline": {"label": "Load B surplus minus Load A surplus", "value": _f(diff, 2), "unit": "$"},
        "plain": (f"Load B pays ${p.a_revenue - p.b_revenue:,.2f} less and runs {(p.a_loaded + p.a_empty) - (p.b_loaded + p.b_empty):,.0f} fewer total miles. "
                  f"The modeled surplus differs by ${float(diff):,.2f}. This is a teaching model, not audited profit."),
        "table": _table([("case", "Load"), ("revenue", "Revenue ($)"), ("loaded", "Loaded miles"), ("empty", "Empty miles"), ("per_loaded", "$ per loaded mile"), ("per_total", "$ per total mile"),
                         ("empty_share", "Empty share (%)"), ("variable", "Variable cost ($)"), ("contribution", "Contribution before fixed ($)"), ("total_cost", "Total modeled cost ($)"), ("surplus", "Modeled surplus ($)")],
                        [row("Load A (baseline)", a), row("Load B (comparison)", b)]),
        "chart": _chart("line", "Empty miles", "Modeled surplus ($)", xs, [("Load A offer", [_f(run(p.a_revenue, p.a_loaded, x)["surplus"], 2) for x in xs]),
                                                                              ("Load B offer", [_f(run(p.b_revenue, p.b_loaded, x)["surplus"], 2) for x in xs])]),
        "invariants": [_check("Surplus equals revenue minus variable cost minus allocated fixed cost", all(r["surplus"] == r["revenue"] - r["variable_cost"] - r["fixed_allocation"] for r in (a, b))),
                       _check("Contribution minus fixed allocation equals surplus", all(r["contribution"] - r["fixed_allocation"] == r["surplus"] for r in (a, b))),
                       _check("Difference reconciles to mileage savings minus revenue given up", diff == (a["total_miles"] - b["total_miles"]) * Decimal(str(p.variable_cost)) - (a["revenue"] - b["revenue"]))],
    }
    if p.trials:
        rng = np.random.default_rng(seed)
        mult = rng.uniform(1 - p.empty_variation, 1 + p.empty_variation, size=(p.trials, 2))
        d = (p.b_revenue - (p.b_loaded + p.b_empty * mult[:, 1]) * p.variable_cost) - (p.a_revenue - (p.a_loaded + p.a_empty * mult[:, 0]) * p.variable_cost)
        out["trial"] = {"trials": p.trials, "p5": _f(np.percentile(d, 5), 2), "p50": _f(np.percentile(d, 50), 2), "p95": _f(np.percentile(d, 95), 2),
                        "share_b_higher": _f((d > 0).mean(), 3), "note": "Empty miles are drawn uniformly around your settings. The band shows the effect of that assumption; it does not validate the model."}
    return out


# --------------------------------------------------------------------------- 3. dispatch paperwork continuity
class ContinuityParams(BaseModel):
    initial_pending: int = Field(30, ge=0, le=500, title="Records pending at the start")
    arrivals: int = Field(15, ge=0, le=200, title="New records per day")
    constrained_capacity: int = Field(10, ge=0, le=300, title="Records reviewed per day during the outage")
    constrained_days: int = Field(4, ge=0, le=30, title="Length of the outage (days)")
    recovery_capacity: int = Field(25, ge=0, le=300, title="Records reviewed per day in recovery")
    alternative_accepts: int = Field(8, ge=0, le=200, title="Alternative intake: requests accepted per day")
    trials: int = Field(0, ge=0, le=2000, title="Optional seeded trials (0 = off)")


def continuity(p: ContinuityParams, seed: int) -> dict[str, Any]:
    kw = dict(initial=p.initial_pending, constrained_capacity=p.constrained_capacity, constrained_days=p.constrained_days, recovery_capacity=p.recovery_capacity)
    base = acc.backlog_path(arrivals=p.arrivals, **kw)
    alt = acc.backlog_path(arrivals=p.arrivals, accepted_per_day=p.alternative_accepts, **kw)
    n = max(len(base["rows"]), len(alt["rows"]))
    pad = lambda rows, key: [r[key] for r in rows] + [None] * (n - len(rows))  # noqa: E731
    days = base["recovery_days"]
    rows = [{"plan": label, **{k: r.get(k, 0) for k in ("day", "phase", "arrivals", "accepted", "newly_deferred", "completed", "pending", "deferred", "outstanding")}}
            for label, res in (("Single queue", base), ("Alternative intake", alt)) for r in res["rows"]]
    out: dict[str, Any] = {
        "headline": {"label": "Extra days to clear the backlog", "value": days, "unit": "days"},
        "plain": (f"After {p.constrained_days} constrained days, {base['pending_after_constraint']} records are pending. "
                  + (f"At {p.recovery_capacity} reviews a day the backlog clears in {days} more days. " if days is not None else "Review capacity does not exceed arrivals, so the backlog does not clear. ")
                  + f"With the alternative intake, {alt['pending_after_constraint']} are pending and {alt['deferred_after_constraint']} are deferred: "
                  f"{alt['outstanding_after_constraint']} outstanding in total. Deferral changes who waits where; it does not finish the work."),
        "summary": {"pending_after_outage": base["pending_after_constraint"], "recovery_days": days, "alternative_pending": alt["pending_after_constraint"],
                    "alternative_deferred": alt["deferred_after_constraint"], "alternative_outstanding": alt["outstanding_after_constraint"], "alternative_recovery_days": alt["recovery_days"]},
        "table": _table([("plan", "Plan"), ("day", "Day"), ("phase", "Phase"), ("arrivals", "Arrivals"), ("accepted", "Accepted"), ("newly_deferred", "Newly deferred"),
                         ("completed", "Completed"), ("pending", "Pending"), ("deferred", "Deferred (still open)"), ("outstanding", "Total outstanding")], rows),
        "chart": _chart("line", "Day", "Records", list(range(n)), [("Single queue: pending", pad(base["rows"], "pending")), ("Alternative intake: pending", pad(alt["rows"], "pending")),
                                                                    ("Alternative intake: deferred", pad(alt["rows"], "deferred"))]),
        "invariants": [_check("Start + arrivals = completed + pending + deferred, in both plans", all(p.initial_pending + r["arrived"] == r["completed"] + r["rows"][-1]["outstanding"] for r in (base, alt))),
                       _check("Deferred records are never counted as completed", all(r["completed"] <= max(p.constrained_capacity, p.recovery_capacity) for r in base["rows"] + alt["rows"])),
                       _check("No negative queues", all(r["pending"] >= 0 and r["deferred"] >= 0 for r in base["rows"] + alt["rows"]))],
    }
    if p.trials:
        rng = np.random.default_rng(seed)
        peaks = np.full(p.trials, p.initial_pending, dtype=float)
        for _ in range(p.constrained_days):
            peaks = np.maximum(0, peaks + rng.poisson(p.arrivals, size=p.trials) - p.constrained_capacity)
        out["trial"] = {"trials": p.trials, "p5": _f(np.percentile(peaks, 5), 1), "p50": _f(np.percentile(peaks, 50), 1), "p95": _f(np.percentile(peaks, 95), 1),
                        "note": "Daily arrivals vary randomly around your average (Poisson). The band is for pending records at the end of the outage; it does not validate the model."}
    return out


# --------------------------------------------------------------------------- 4. passenger counting
class PassengerParams(BaseModel):
    travelers: int = Field(4, ge=1, le=500, title="Travelers")
    bus_miles: float = Field(3, ge=0, le=100, title="Bus leg (miles)")
    rail_miles: float = Field(7, ge=0, le=200, title="Rail leg (miles)")
    direct_miles: float = Field(10, ge=0, le=300, title="Direct ride (miles)")


def passenger(p: PassengerParams, seed: int) -> dict[str, Any]:
    direct = acc.passenger_activity(p.travelers, [("direct service", p.direct_miles)])
    two = acc.passenger_activity(p.travelers, [("bus", p.bus_miles), ("rail", p.rail_miles)])
    xs = sorted({1, 2, 4, 6, 8, 10, p.travelers})
    row = lambda label, r: {"case": label, "travelers": r["travelers"], "journeys": r["linked_journeys"], "boardings": r["unlinked_trips"],  # noqa: E731
                            "transfers": r["transfers"], "passenger_miles": _f(r["passenger_miles"])}
    return {
        "headline": {"label": "Extra boardings from the transfer", "value": two["unlinked_trips"] - direct["unlinked_trips"], "unit": "boardings"},
        "plain": f"The same {p.travelers} travelers make {direct['unlinked_trips']} boardings on the direct ride and {two['unlinked_trips']} with a transfer. A boarding count alone cannot tell you how many people traveled.",
        "table": _table([("case", "Service pattern"), ("travelers", "Travelers"), ("journeys", "Linked journeys"), ("boardings", "Boardings (unlinked trips)"), ("transfers", "Transfers"), ("passenger_miles", "Passenger-miles")],
                        [row("Direct ride (baseline)", direct), row("Bus then rail (comparison)", two)]),
        "chart": _chart("bar", "Travelers", "Boardings", xs, [("Direct ride", xs), ("Bus then rail", [2 * x for x in xs])]),
        "invariants": [_check("Journeys equal travelers in both patterns", direct["linked_journeys"] == two["linked_journeys"] == p.travelers),
                       _check("Boardings equal journeys times legs", two["unlinked_trips"] == 2 * p.travelers),
                       _check("Passenger-miles depend on distance ridden, not on transfers", two["passenger_miles"] == p.travelers * (Decimal(str(p.bus_miles)) + Decimal(str(p.rail_miles))))],
    }


# --------------------------------------------------------------------------- registry and helpers
MODELS: dict[str, tuple[type[BaseModel], Any]] = {
    "intermodal-accounting": (IntermodalParams, intermodal),
    "empty-mile-economics": (EmptyMileParams, empty_miles),
    "paperwork-continuity": (ContinuityParams, continuity),
    "passenger-counting": (PassengerParams, passenger),
}
# Parameters varied by the sensitivity analysis and highlighted in the UI.
LEVERS = {
    "intermodal-accounting": ["cargo_tons", "rail_change_miles"],
    "empty-mile-economics": ["a_empty", "b_empty", "variable_cost", "b_revenue"],
    "paperwork-continuity": ["constrained_capacity", "recovery_capacity", "constrained_days", "arrivals"],
    "passenger-counting": ["travelers"],
}
_FINE = {"variable_cost", "empty_variation"}


def parameter_schema(slug: str) -> list[dict[str, Any]]:
    cls, _ = MODELS[slug]
    out = []
    for name, f in cls.model_fields.items():
        meta = {type(x).__name__: x for x in f.metadata}
        lo = getattr(meta.get("Ge"), "ge", None)
        hi = getattr(meta.get("Le"), "le", None)
        is_int = f.annotation in (int, "int")
        out.append({"name": name, "title": f.title or name, "type": "integer" if is_int else "number", "default": f.default,
                    "min": lo, "max": hi, "step": 0.05 if name in _FINE else 1, "lever": name in LEVERS.get(slug, [])})
    return out


def run_model(slug: str, params: dict[str, Any], seed: int) -> dict[str, Any]:
    if slug not in MODELS:
        raise KeyError(slug)
    cls, fn = MODELS[slug]
    p = cls(**params)
    result = fn(p, int(seed))
    result.update({"model": slug, "seed": int(seed), "params": p.model_dump(), "synthetic": True,
                   "notice": "Synthetic and illustrative. Every quantity is fictional; this is not a prediction, a rate quote or advice about any real carrier, agency or route."})
    return result


def sensitivity(slug: str, params: dict[str, Any], seed: int) -> dict[str, Any]:
    """One-at-a-time sensitivity of the headline result to each lever (low / high setting)."""
    cls, _ = MODELS[slug]
    base = cls(**params)

    def run(overrides: dict[str, Any]) -> float | None:
        return run_model(slug, base.model_dump() | ({"trials": 0} if "trials" in cls.model_fields else {}) | overrides, seed)["headline"]["value"]

    rows = []
    for field in parameter_schema(slug):
        if not field["lever"]:
            continue
        name, cur = field["name"], getattr(base, field["name"])
        span = abs(cur) * 0.25 or 1
        low_v, high_v = max(field["min"], cur - span), min(field["max"], cur + span)
        if field["type"] == "integer":
            low_v, high_v = max(field["min"], min(cur - 1, round(low_v))), min(field["max"], max(cur + 1, round(high_v)))
        rows.append({"parameter": name, "title": field["title"], "low_setting": round(low_v, 3), "high_setting": round(high_v, 3),
                     "low_result": run({name: low_v}), "high_result": run({name: high_v})})
    rows.sort(key=lambda r: -abs((r["high_result"] or 0) - (r["low_result"] or 0)))
    return {"model": slug, "seed": seed, "base_result": run({}), "rows": rows, "synthetic": True,
            "method": "One at a time: each input is moved 25% down and up (whole numbers move by at least one) while everything else stays at your settings. A blank result means the backlog never clears."}
