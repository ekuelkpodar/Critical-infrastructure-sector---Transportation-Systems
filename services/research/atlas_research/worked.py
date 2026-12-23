"""Worked answers. The assistant never does arithmetic in prose: every number below comes from the tested accounting functions."""
from __future__ import annotations

import re
from typing import Any

from atlas_analytics.compat import edition_answer
from atlas_simulation import accounting as acc


def _n(v: Any) -> str:
    return f"{float(v):,.2f}".rstrip("0").rstrip(".")


def _named_load(q: str) -> tuple[str, list[tuple[str, str]]] | None:
    """Cargo weight and legs stated in the question, such as "12 tons ... truck 40, rail 600 and truck 60 miles"."""
    q = q.replace(",", "") if re.search(r"\d,\d{3}", q) else q
    tons = re.search(r"(\d+(?:\.\d+)?)[ -]*(?:short )?tons?\b", q)
    legs = [(mode, a or b) for a, m1, mode2, b in re.findall(r"(\d+(?:\.\d+)?) miles? (?:by|on|of) (?:a )?(truck|rail|barge|ship|air|pipeline)|\b(truck|rail|barge|ship|air|pipeline) (?:for |goes |leg of )?(\d+(?:\.\d+)?)", q) for mode in [m1 or mode2]]
    return (tons[1], legs) if tons and legs else None


def _load(q: str) -> dict[str, Any]:
    named = _named_load(q)
    tons, route = named or (acc.FOLLOW_A_LOAD["tons"], acc.FOLLOW_A_LOAD["legs"])
    f = acc.freight_activity(tons, route)
    if len(f["legs"]) == 1:
        return {"title": "One load, one leg", "answer": f"{_n(f['cargo_short_tons'])} short tons over {_n(f['loaded_miles'])} loaded miles is {_n(f['ton_miles'])} ton-miles. It is one shipment of {_n(f['cargo_short_tons'])} short tons.",
                "steps": [f"{_n(f['cargo_short_tons'])} tons x {_n(f['loaded_miles'])} miles = {_n(f['ton_miles'])} ton-miles"], "routes": [("Follow a load", "/freight#follow")], "sources": ["faf5-guide", "applied-insight-synthetic"]}
    legs = [f"Leg {x['leg']} ({x['mode']}): {_n(f['cargo_short_tons'])} tons x {_n(x['miles'])} miles = {_n(x['ton_miles'])} ton-miles" for x in f["legs"]]
    return {"title": f"One load, {len(f['legs'])} legs", "answer": (("" if named else "Here is the Atlas's worked example. ") + f"It is the same freight on every leg. Changing vehicle does not create new cargo, so {_n(f['cargo_short_tons'])} short tons stay {_n(f['cargo_short_tons'])}. "
            f"What adds up is activity: {_n(f['ton_miles'])} ton-miles over {_n(f['loaded_miles'])} miles. Adding the weight again on each leg would count it {len(f['legs'])} times."),
            "steps": legs + [f"Total: {_n(f['ton_miles'])} ton-miles, 1 shipment, {f['modal_transfers']} transfers between modes"], "routes": [("Follow a load", "/freight#follow"), ("Intermodal accounting lab", "/lab?model=intermodal-accounting")],
            "sources": ["faf5-guide", "applied-insight-synthetic"]}


def _surplus(q: str) -> dict[str, Any]:
    a, b = acc.load_economics(**acc.LOAD_A), acc.load_economics(**acc.LOAD_B)
    line = lambda n, r: f"{n}: ${_n(r['revenue'])} revenue - ${_n(r['variable_cost'])} variable cost ({_n(r['total_miles'])} miles) - ${_n(r['fixed_allocation'])} fixed = ${_n(r['surplus'])}"  # noqa: E731
    return {"title": "Lower pay, higher surplus", "answer": (f"Because empty miles cost money too. Load B pays ${_n(a['revenue'] - b['revenue'])} less but runs {_n(a['total_miles'] - b['total_miles'])} fewer miles, "
            f"which saves ${_n(a['variable_cost'] - b['variable_cost'])}. It leaves ${_n(b['surplus'])} against ${_n(a['surplus'])}, or ${_n(b['surplus'] - a['surplus'])} more. These are fictional loads and a simplified cost model."),
            "steps": [line("Load A", a), line("Load B", b)], "routes": [("Dispatch workbench", "/dispatch"), ("Empty-mile lab", "/lab?model=empty-mile-economics")], "sources": ["applied-insight-synthetic"]}


def _boardings(q: str) -> dict[str, Any]:
    r = acc.passenger_activity(4, acc.BUS_RAIL)
    d = acc.passenger_activity(4, [("direct service", 10)])
    return {"title": "Boardings are not people", "answer": (f"Not necessarily. Transit counts a boarding each time someone gets on a vehicle. {r['travelers']} people who each take a bus and then a train make {r['unlinked_trips']} boardings, "
            f"but only {r['linked_journeys']} journeys. On a direct service the same people would make {d['unlinked_trips']} boardings. The boarding count alone cannot tell you which happened."),
            "steps": [f"{r['travelers']} travelers x 2 legs = {r['unlinked_trips']} boardings", f"{r['travelers']} travelers x {_n(r['miles_per_journey'])} miles = {_n(r['passenger_miles'])} passenger-miles either way"],
            "routes": [("Passenger journey", "/passengers#journey"), ("Passenger-counting lab", "/lab?model=passenger-counting")], "sources": ["fta-ntd-annual", "applied-insight-synthetic"]}


def _teu(q: str) -> dict[str, Any]:
    a, b = acc.teu([(20, 2)]), acc.teu([(40, 1)])
    return {"title": "Containers, TEU and weight", "answer": (f"They measure different things. Two 20-foot boxes are {_n(a['nominal_teu'])} nominal TEU and {a['boxes']} containers. One 40-foot box is also {_n(b['nominal_teu'])} nominal TEU but {b['boxes']} container. "
            "Neither number tells you the cargo weight, because a box can be full, half full or empty."), "steps": ["2 x 20 ft = 2 TEU, 2 containers", "1 x 40 ft = 2 TEU, 1 container"],
            "routes": [("Containers explained", "/encyclopedia#container"), ("Maritime mode", "/modes/maritime")], "sources": ["bic", "imo-vgm"]}


_WORKED = [
    (r"(?=.*\btons?\b)(?=.*\b(legs?|transfers?|modes?|36|triple|again)\b)(?=.*\b(why|still|same|count|add|sum)\b)(?!.*\bton-miles? (trend|in \d{4}))", _load),
    (r"(?=.*\b(lower|less|cheaper|smaller)\b)(?=.*\b(pay|paying|paid|revenue|rate|offer)\b)(?=.*\b(surplus|profit|more|better|higher)\b)", _surplus),
    (r"(?=.*\bboardings?\b)(?=.*\b(people|persons?|travell?ers?|riders?|journeys?|trips?)\b)", _boardings),
    (r"(?=.*\bteus?\b)(?=.*\b(weigh|weight|tons?|tonnage|containers?|differ|same)\b)", _teu),
]


def worked_answer(question: str) -> dict[str, Any] | None:
    q = question.lower()
    ed = edition_answer(q)
    if ed or (re.search(r"\bfaf\b", q) and re.search(r"\b(compar|splice|join|combine|trend|releases?|editions?|versions?)", q)):
        if ed is None:
            return {"title": "Check the editions first", "answer": ("Only if they are the same edition. Each FAF generation is rebuilt on a new survey base year: FAF5 uses 2017. "
                    "Releases with the same first number revise one another, so take all years from the newest one. Releases with different first numbers must not be joined into a trend. Tell me the two names, for example FAF5.6 and FAF5.7.1, and I can check them."),
                    "steps": ["1. Read the edition name on each download", "2. Different first number: do not join", "3. Same first number: use the newest release for every year"], "routes": [("Freight data notes", "/sources?dataset=faf5-margins"), ("Freight", "/freight")], "sources": ["faf5", "faf5-guide"]}
        verdict = "Yes." if ed["comparable"] else "Not as one series."
        return {"title": "Edition check", "answer": f"{verdict} {' '.join(ed['reasons'])} {ed['suggestion'] or ''}".strip(), "steps": [f"Editions named: {' and '.join(ed.get('generations', []))}", f"Survey base years: {' and '.join(str(y) for y in ed.get('base_years', []))}"],
                "routes": [("Freight data notes", "/sources?dataset=faf5-margins")], "sources": ["faf5", "faf5-guide"]}
    if _named_load(q):
        return _load(q)
    for pattern, fn in _WORKED:
        if re.search(pattern, q):
            return fn(q)
    return None
