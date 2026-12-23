"""Decides whether two series may share a chart. The answer always comes with plain reasons and what to do instead."""
from __future__ import annotations

import re
from typing import Any

BASIS_FIELDS = ("panel", "measure_type", "price_basis", "geographic_basis", "time_basis", "mode_definition", "denominator")
_FAF = re.compile(r"\bfaf\s?-?(\d)(?:\.(\d+(?:\.\d+)*))?", re.I)


def compare_metrics(a: dict[str, Any], b: dict[str, Any]) -> dict[str, Any]:
    """`a` and `b` are metric dictionaries. Blocks mixing different units, prices, place rules, calendars or projections."""
    blockers: list[str] = []
    if a.get("panel") != b.get("panel"):
        blockers.append(f"They answer different questions: {a.get('panel')} and {b.get('panel')} measures are kept on separate charts.")
    if a.get("unit") != b.get("unit"):
        blockers.append(f"The units differ: {a.get('unit')} and {b.get('unit')}.")
    if (a.get("measure_type") == "projection") != (b.get("measure_type") == "projection"):
        blockers.append("One is a projection and the other is not. A scenario must not look like a continuation of observed data.")
    if a.get("price_basis") != b.get("price_basis"):
        blockers.append(f"The price basis differs: {a.get('price_basis') or 'not a money measure'} and {b.get('price_basis') or 'not a money measure'}.")
    if a.get("time_basis") != b.get("time_basis"):
        blockers.append(f"The reporting periods differ: {a.get('time_basis')} and {b.get('time_basis')}.")
    if a.get("geographic_basis") != b.get("geographic_basis"):
        blockers.append(f"Places are assigned differently: {a.get('geographic_basis')} and {b.get('geographic_basis')}.")
    if a.get("mode_definition") != b.get("mode_definition"):
        blockers.append(f"The mode categories differ: {a.get('mode_definition') or 'none'} and {b.get('mode_definition') or 'none'}.")
    if a.get("denominator") != b.get("denominator"):
        blockers.append("The rates have different denominators.")
    return {"comparable": not blockers, "reasons": blockers,
            "suggestion": None if not blockers else "Show each measure in its own chart with its own axis, and describe them side by side in words."}


def compare_faf_editions(text_a: str, text_b: str) -> dict[str, Any]:
    """FAF generations use different survey base years. Releases inside one generation are revisions of the same series."""
    base = {"3": 2007, "4": 2012, "5": 2017, "6": 2022}
    ma, mb = _FAF.search(text_a), _FAF.search(text_b)
    if not ma or not mb:
        return {"comparable": None, "reasons": ["Name two editions, for example FAF5.6 and FAF5.7.1."], "suggestion": "Check the edition on each download."}
    ga, gb = ma.group(1), mb.group(1)
    if ga != gb:
        return {"comparable": False, "generations": [f"FAF{ga}", f"FAF{gb}"], "base_years": [base.get(ga), base.get(gb)],
                "reasons": [f"FAF{ga} is built on {base.get(ga, 'an unknown base year')} and FAF{gb} on {base.get(gb, 'an unknown base year')}. Methods, commodity detail and zones changed between them, so a difference may come from the method and not from freight."],
                "suggestion": "Use one edition for a trend. Report the other separately with its own label."}
    same = ma.group(2) == mb.group(2)
    return {"comparable": same, "generations": [f"FAF{ga}", f"FAF{gb}"], "base_years": [base.get(ga)] * 2,
            "reasons": ["Both names point to the same release."] if same else ["Both share a base year, but the later release revises earlier years. Joining part of one to part of the other would mix revisions into the trend."],
            "suggestion": None if same else "Take every year from the later release. Compare releases only to study revisions."}


def edition_answer(question: str) -> dict[str, Any] | None:
    found = [mo.group(0) for mo in _FAF.finditer(question)]
    return compare_faf_editions(found[0], found[1]) if len(found) >= 2 else None
