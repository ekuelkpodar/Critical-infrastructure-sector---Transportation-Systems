#!/usr/bin/env python3
"""Offline consumer: read the evidence bundle and write a Georgia and United States comparison.

Uses the Python standard library only. No network, no database, no AI key.

    uv run atlas export-evidence
    python3 scripts/georgia_comparison.py exports/transportation-evidence.json --out exports/georgia-comparison.md
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

SUPPORTED = "1."
PANELS = (("freight", "Freight"), ("passenger", "Passengers"), ("infrastructure", "Infrastructure and service"), ("economic", "Economy and jobs"))
KIND = {"observation": "", "modeled_estimate": "modeled estimate", "projection": "projection"}


def load(path: Path) -> dict:
    bundle = json.loads(path.read_text(encoding="utf-8"))
    if not str(bundle.get("schema_version", "")).startswith(SUPPORTED):
        raise SystemExit(f"Unsupported schema version: {bundle.get('schema_version')!r}")
    if bundle.get("sector") != "transportation-systems":
        raise SystemExit(f"This bundle is for another sector: {bundle.get('sector')!r}")
    claimed = bundle.pop("checksum", None)
    actual = hashlib.sha256(json.dumps(bundle, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    if claimed != actual:
        raise SystemExit("Checksum mismatch: the file was changed after export.")
    return bundle


def show(record: dict) -> str:
    if record["value"] is None:
        return f"missing ({record['suppression_status'].replace('_', ' ')})"
    v = record["value"]
    return f"{v:,.0f}" if abs(v) >= 100 or float(v).is_integer() else f"{v:,.2f}"


def compare(bundle: dict, region: str = "13") -> list[dict]:
    """Latest period that both places report for the same measure and entity. Nothing is combined across measures."""
    cells: dict[tuple, dict[str, dict]] = {}
    for r in bundle["records"]:
        if r["type"] == "statistical_observation" and r["kind"] != "projection" and r["region_code"] in ("US", region):
            cells.setdefault((r["title"], r["entity_key"], r["period"], r["unit"], r["dataset_version"]), {})[r["region_code"]] = r
    latest: dict[tuple, tuple] = {}
    for key, pair in cells.items():
        if {"US", region} <= pair.keys() and key[2] >= latest.get(key[:2], (("", "", ""),))[0][2]:
            latest[key[:2]] = (key, pair)
    rows = []
    for (title, *_), (key, pair) in sorted(latest.items()):
        here, us = pair[region], pair["US"]
        additive = here["value"] is not None and us["value"] and not {"average", "median", "share", "rate"} & set(title.lower().split())
        rows.append({"measure": title, "of": here["entity_label"] or "", "panel": here["panel"], "period": key[2], "unit": key[3], "place": show(here), "nation": show(us),
                     "share": f"{100 * here['value'] / us['value']:.1f}%" if additive else "", "note": "; ".join(x for x in (KIND[here["kind"]], here["geographic_basis"]) if x), "dataset": f"{here['dataset_id']} {here['dataset_version']}", "sources": here["source_ids"]})
    return rows


def render(bundle: dict, rows: list[dict]) -> str:
    out = ["# Georgia and the United States", "", "Each row uses one measure, one unit and one period for both places. There is no overall score, and a bigger number is not a better one.", ""]
    unknown = {str(r["panel"]) for r in rows} - {k for k, _ in PANELS}
    if unknown:
        raise SystemExit(f"Unknown panel in the bundle: {', '.join(sorted(unknown))}")   # never drop a row in silence
    for key, name in PANELS:
        part = [r for r in rows if r["panel"] == key]
        if part:
            out += [f"## {name}", "", "| Measure | Of | Period | Georgia | United States | Georgia share | Unit | Note |", "|---|---|---|---:|---:|---:|---|---|"]
            out += [f"| {r['measure']} | {r['of']} | {r['period']} | {r['place']} | {r['nation']} | {r['share']} | {r['unit']} | {r['note']} |" for r in part] + [""]
    used = {s for r in rows for s in r["sources"]}
    out += ["## Sources", ""] + [f"- {s['name']}, {s['publisher']}. {s['url']}" for s in bundle["sources"] if s["id"] in used]
    out += ["", "Datasets: " + "; ".join(sorted({r["dataset"] for r in rows})) + ".", "", bundle["notice"], ""]
    return "\n".join(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("bundle", type=Path)
    ap.add_argument("--out", type=Path)
    a = ap.parse_args()
    bundle = load(a.bundle)
    rows = compare(bundle)
    if not rows:
        raise SystemExit("No measure is reported for both Georgia and the United States in the same period.")
    text = render(bundle, rows)
    if a.out:
        a.out.parent.mkdir(parents=True, exist_ok=True)
        a.out.write_text(text, encoding="utf-8")
        print(f"{a.out}: {len(rows)} measures")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
