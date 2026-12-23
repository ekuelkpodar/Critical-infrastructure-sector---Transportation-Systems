"""Freight Analysis Framework 5 (FAF5.7.1) adapter: national and state margins only.

The state file is an origin-destination table. It is read as a stream and summed in memory to margins
(mode, commodity, trade type, distance band, state where the domestic movement begins). No origin-destination
pair is ever written to a snapshot, a log or the database.
"""
from __future__ import annotations

import csv
import io
import zipfile
from collections import defaultdict
from pathlib import Path

from sector_core.settings import get_settings

from .core import ObservationRecord, SchemaDrift, Snapshot, download, http_client, sha256_file, today

URL = "https://faf.ornl.gov/faf5/Data/Download_Files/FAF5.7.1_State.zip"
EDITION = "FAF5.7.1"
MODES = {"1": ("truck", "Truck"), "2": ("rail", "Rail"), "3": ("water", "Water"), "4": ("air", "Air (includes truck-air)"), "5": ("multiple", "Multiple modes and mail"),
         "6": ("pipeline", "Pipeline"), "7": ("other", "Other and unknown"), "8": ("none", "No domestic mode")}
TRADE = {"1": ("domestic", "Domestic flows"), "2": ("import", "Import flows (domestic portion)"), "3": ("export", "Export flows (domestic portion)")}
BANDS = {"1": "Below 100 miles", "2": "100-249 miles", "3": "250-499 miles", "4": "500-749 miles", "5": "750-999 miles", "6": "1,000-1,499 miles", "7": "1,500-2,000 miles", "8": "Over 2,000 miles"}
SCTG = dict(zip([f"{i:02d}" for i in (*range(1, 42), 43)], """Live animals and fish|Cereal grains|Other agricultural products|Animal feed|Meat and seafood|Milled grain products|Other foodstuffs|Alcoholic beverages|Tobacco products|Building stone|Natural sands|Gravel|Nonmetallic minerals|Metallic ores|Coal|Crude petroleum|Gasoline|Fuel oils|Natural gas and other fossil products|Basic chemicals|Pharmaceuticals|Fertilizers|Chemical products|Plastics and rubber|Logs|Wood products|Newsprint and paper|Paper articles|Printed products|Textiles and leather|Nonmetallic mineral products|Base metals|Articles of base metal|Machinery|Electronics|Motorized vehicles|Transportation equipment|Precision instruments|Furniture|Miscellaneous manufactured products|Waste and scrap|Mixed freight""".split("|"), strict=True))
YEARS = tuple(range(2017, 2025))
PROJECTED = (2030, 2035, 2040, 2045, 2050)
MEASURES = {"tons": ("freight-tons", "thousand short tons"), "value": ("freight-value", "million 2017 dollars"), "tmiles": ("freight-ton-miles", "million short ton-miles")}
PROJECTION = {"tons": ("freight-tons-projected", "thousand short tons"), "value": ("freight-value-projected", "million 2017 dollars")}
REQUIRED = {"dms_origst", "dms_destst", "dms_mode", "sctg2", "trade_type", "dist_band"}


def aggregate(lines) -> dict[tuple, float]:
    """(measure, year, dimension, code, region) -> sum. Destination is checked for presence but never kept."""
    reader = csv.reader(lines)
    header = next(reader)
    want = REQUIRED | {f"{meas}_{y}" for meas in MEASURES for y in YEARS} | {f"{meas}_{y}" for meas in PROJECTION for y in PROJECTED}
    if not want <= set(header):
        raise SchemaDrift(f"FAF5: expected columns are missing: {sorted(want - set(header))[:8]}")
    ix = {h: i for i, h in enumerate(header)}
    o, mo, sc, tr, db = (ix[k] for k in ("dms_origst", "dms_mode", "sctg2", "trade_type", "dist_band"))
    hist = [(meas, y, ix[f"{meas}_{y}"]) for meas in MEASURES for y in YEARS]
    proj = [(meas, y, ix[f"{meas}_{y}"]) for meas in PROJECTION for y in PROJECTED]
    acc: dict[tuple, float] = defaultdict(float)
    for r in reader:
        mode, com, trade, band, st = r[mo], r[sc].zfill(2), r[tr], r[db], r[o].zfill(2)
        if mode not in MODES or com not in SCTG or trade not in TRADE:
            raise SchemaDrift(f"FAF5: unexpected code (mode {mode!r}, commodity {com!r}, trade {trade!r})")
        for meas, y, i in hist:
            v = float(r[i] or 0)
            if not v:
                continue
            for dim, code in (("total", "total"), ("mode", mode), ("sctg", com), ("trade", trade), ("band", band)):
                acc[(meas, y, dim, code, "US")] += v
            acc[(meas, y, "total", "total", st)] += v
        for meas, y, i in proj:
            v = float(r[i] or 0)
            acc[(meas, y, "total", "total", "US")] += v
            acc[(meas, y, "mode", mode, "US")] += v
    return acc


def to_records(acc: dict[tuple, float]) -> list[ObservationRecord]:
    out = []
    for (meas, y, dim, code, region), v in sorted(acc.items()):
        metric, unit = MEASURES[meas] if y in YEARS else PROJECTION[meas]
        if dim == "total":
            etype, key, label = "mode", "fafmode:total", "All FAF modes"
        elif dim == "mode":
            etype, key, label = "mode", f"fafmode:{MODES[code][0]}", MODES[code][1]
        elif dim == "sctg":
            etype, key, label = "commodity", f"sctg:{code}", SCTG[code]
        elif dim == "trade":
            etype, key, label = "trade_type", f"trade:{TRADE[code][0]}", TRADE[code][1]
        else:
            if code not in BANDS:
                continue
            etype, key, label = "distance_band", f"band:{code}", BANDS[code]
        out.append(ObservationRecord(
            metric=metric, entity_type=etype, entity_key=key, entity_label=label, region_code=region, period=str(y), value=round(v, 1), unit=unit,
            quality_flag="projection" if y in PROJECTED else ("benchmark year" if y == 2017 else "modeled estimate"),
            coverage=f"{EDITION}; " + ("freight whose domestic movement begins in this state" if region != "US" else "United States, domestic portion of movements")))
    return out


def fetch(path: Path | None = None) -> Snapshot:
    if path is None:
        with http_client(600) as c:
            path = download(c, URL, get_settings().raw_dir / "faf5" / "FAF5.7.1_State.zip")
    with zipfile.ZipFile(path) as z:
        name = next(n for n in z.namelist() if n.endswith(".csv"))
        with z.open(name) as fh:
            acc = aggregate(io.TextIOWrapper(fh, encoding="utf-8-sig", newline=""))
    return Snapshot(dataset="faf5-margins", adapter="faf5", version_label=f"5.7.1-{today().isoformat()}", retrieved_at=today(), source_urls=[URL],
                    raw_checksums={"FAF5.7.1_State.zip": sha256_file(path)}, records=to_records(acc), release_vintage=f"{EDITION} (base year 2017)",
                    notes=["Origin-destination rows were summed in memory to margins; no origin-destination pair is stored.",
                           "FAF6 (base year 2022) could not be retrieved from the publisher's site by an automated client; it must not be spliced onto this series."])
