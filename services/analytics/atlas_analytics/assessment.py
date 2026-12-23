"""Scoring for the educational self-assessment. Pure functions: nothing here stores or logs responses.

Five situations are kept apart, because mixing them would make the score lie:
- unanswered: no response yet;
- unknown: the person answered "I don't know" - not scored, and it lowers coverage;
- absent: the practice does not exist - scored as 0;
- not applicable: removed from the total;
- scored: maturity 1 to 5.
A score is always reported together with coverage. It is not a certification.
"""
from __future__ import annotations

from typing import Any

LEVELS = ["Absent", "Initial", "Developing", "Defined", "Managed", "Continuously improving"]
STATES = ("scored", "absent", "unknown", "not_applicable")
TARGET = 3  # "Defined" is the illustrative baseline the plan works towards
HORIZONS = ("30 days", "90 days", "365 days")
REVIEW = {"30 days": "Review monthly until closed", "90 days": "Review every quarter", "365 days": "Review once a year"}


def _response(r: dict[str, Any] | None) -> tuple[str, int | None]:
    if not r:
        return "unanswered", None
    state = r.get("state") or ("scored" if r.get("level") else "unanswered")
    if state == "scored":
        lvl = int(r.get("level") or 0)
        return ("scored", min(5, lvl)) if lvl >= 1 else ("unanswered", None)
    return (state, 0) if state == "absent" else (state, None)


def score(template: dict[str, Any], responses: dict[str, dict[str, Any]], weights: dict[str, float] | None = None) -> dict[str, Any]:
    weights = weights or {}
    counts = dict.fromkeys(("scored", "absent", "unknown", "not_applicable", "unanswered"), 0)
    domains_out, actions, evidenced = [], [], 0
    for d in template["domains"]:
        values, local = [], dict.fromkeys(counts, 0)
        for p in d["practices"]:
            r = responses.get(p["key"])
            state, level = _response(r)
            local[state] += 1
            counts[state] += 1
            if level is not None:
                values.append(level)
            checked = bool((r or {}).get("evidence_checked"))
            evidenced += checked and state == "scored"
            if state in ("not_applicable", "unanswered") or (state == "scored" and level >= TARGET and (checked or level == 5)):
                continue
            if state == "unknown":
                horizon, why = "30 days", "Nobody knows yet. Find out before planning anything else."
            elif state == "absent" or level == 1:
                horizon, why = "30 days" if d.get("first") else "90 days", "The practice is missing or depends on one person."
            elif level < TARGET:
                horizon, why = "90 days", "The practice exists but is not documented and repeated."
            else:
                horizon, why = "365 days", "Rated defined or better, but the evidence has not been checked."
            actions.append({"domain": d["name"], "domain_key": d["key"], "practice_key": p["key"], "practice": p["text"], "state": state, "level": level,
                            "horizon": horizon, "why": why, "role": p.get("role") or d.get("role"), "evidence": p.get("evidence"),
                            "review_interval": REVIEW[horizon], "read_more": d.get("read_more")})
        applicable = len(d["practices"]) - local["not_applicable"]
        domains_out.append({"key": d["key"], "name": d["name"], "score": round(sum(values) / len(values), 2) if values else None, "weight": float(weights.get(d["key"], 1)),
                            "coverage_percent": round(100 * len(values) / applicable) if applicable else None, "applicable": applicable, "practices": len(d["practices"]), "states": local,
                            "read_more": d.get("read_more")})
    actions.sort(key=lambda a: (HORIZONS.index(a["horizon"]), a["state"] != "absent", a["level"] or 0, a["domain"]))
    scored = [d for d in domains_out if d["score"] is not None and d["weight"] > 0]
    total_w = sum(d["weight"] for d in scored)
    total = sum(counts.values())
    applicable = total - counts["not_applicable"]
    answered = counts["scored"] + counts["absent"]
    return {
        "domains": domains_out,
        "overall": round(sum(d["score"] * d["weight"] for d in scored) / total_w, 2) if total_w else None,
        "coverage": {"questions": total, "applicable": applicable, "with_a_score": answered, "percent": round(100 * answered / applicable) if applicable else None,
                     "evidence_checked": evidenced, **counts},
        "unscored_domains": [d["name"] for d in domains_out if d["score"] is None],
        "plan": {h: [a for a in actions if a["horizon"] == h] for h in HORIZONS},
        "target_level": TARGET, "levels": LEVELS, "disclaimer": template.get("disclaimer"),
        "reading": "Read the score and the coverage together. A high score on few answers says little.",
    }
