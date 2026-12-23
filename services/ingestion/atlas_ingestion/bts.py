"""Bureau of Transportation Statistics open-data adapter (Socrata, keyless).

Two registered datasets come from here:
- Monthly Transportation Statistics (crem-w557): national monthly indicators, one column per indicator;
- Transportation Economic Trends (tcq5-4pgu): long-format table, of which tables 2.1 and 8.1 are used.
Only national aggregates are read. Port-, airport- and lane-level BTS files are deliberately not used.
"""
from __future__ import annotations

from datetime import date
from typing import Any

from .core import ObservationRecord, SchemaDrift, Snapshot, http_client, request_with_retry, today

MTS = "https://data.bts.gov/resource/crem-w557.json"
TET = "https://data.bts.gov/resource/tcq5-4pgu.json"
START = "2015-01"

# The two air-cargo columns are named "millions" but are published in single ton-miles, so they are scaled here.
# column -> (metric, entity_type, entity_key, label, unit, scale)
MTS_COLUMNS: dict[str, tuple[str, str, str, str, str, float]] = {
    "u_s_airline_traffic_total_non_seasonally_adjusted": ("airline-enplanements", "service", "service:airline-total", "U.S. airlines, all scheduled traffic", "passengers", 1),
    "u_s_airline_traffic_domestic_non_seasonally_adjusted": ("airline-enplanements", "service", "service:airline-domestic", "U.S. airlines, domestic", "passengers", 1),
    "u_s_airline_traffic_international_non_seasonally_adjusted": ("airline-enplanements", "service", "service:airline-international", "U.S. airlines, international", "passengers", 1),
    "u_s_air_carrier_cargo_millions_of_revenue_ton_miles_domestic": ("air-cargo-ton-miles", "service", "service:air-cargo-domestic", "U.S. air carriers, domestic cargo", "million revenue ton-miles", 1e-6),
    "u_s_air_carrier_cargo_millions_of_revenue_ton_miles_international": ("air-cargo-ton-miles", "service", "service:air-cargo-international", "U.S. air carriers, international cargo", "million revenue ton-miles", 1e-6),
    "system_use_freight_rail": ("rail-carloads", "mode", "mode:freight-rail", "Freight rail", "carloads", 1),
    "system_use_freight_rail_1": ("rail-intermodal-units", "mode", "mode:freight-rail", "Freight rail", "intermodal units", 1),
    "system_use_highway_vehicle_4": ("vehicle-miles", "mode", "mode:highway-motor-carrier", "All vehicles, all roads and streets", "vehicle-miles", 1),
    "highway_fuel_prices_on_highway": ("diesel-price", "series", "series:on-highway-diesel", "On-highway diesel, U.S. average retail", "dollars per gallon", 1),
    "highway_fuel_prices_regular": ("gasoline-price", "series", "series:regular-gasoline", "Regular gasoline, U.S. average retail", "dollars per gallon", 1),
    "transportation_services_index_freight": ("transportation-services-index", "series", "series:tsi-freight", "Freight", "index (2000 = 100)", 1),
    "transportation_services_index_passenger": ("transportation-services-index", "series", "series:tsi-passenger", "Passenger", "index (2000 = 100)", 1),
    "transborder_total_north_american_freight": ("transborder-freight-value", "trade_type", "trade:north-america", "Freight with Canada and Mexico, all modes", "current dollars", 1),
}
# These columns are read when present but their units are not documented in the published metadata, so they are not loaded.
UNDOCUMENTED = ("u_s_waterway_tonnage", "truck_tonnage_index", "passenger_rail_passengers", "passenger_rail_passenger_miles")

TET_SERIES: dict[tuple[str, str, str], tuple[str, str, str, str, str]] = {
    ("2.1", "Transportation", "Percent of U.S. GDP"): ("gdp-share", "sector", "sector:transportation-systems", "Transportation-related final demand", "percent"),
    ("2.1", "Transportation", "Current dollars (billions)"): ("gdp-contribution-current", "sector", "sector:transportation-systems", "Transportation-related final demand", "billion current dollars"),
    ("2.1", "Transportation", "Chained 2017 dollars (billions)"): ("gdp-contribution-real", "sector", "sector:transportation-systems", "Transportation-related final demand", "billion chained 2017 dollars"),
    **{("8.1", k, "Current dollars (billions)"): ("transport-capital-stock", "series", f"series:capital-{slug}", label, "billion current dollars") for k, slug, label in (
        ("Total", "total", "All transportation capital stock"), ("Highways and streets", "highways", "Highways and streets (public)"), ("Rail", "rail", "Rail (for-hire)"),
        ("Air", "air", "Air (for-hire)"), ("Truck", "truck", "Truck (for-hire)"), ("Water", "water", "Water (for-hire)"),
        ("Transit and passenger ground", "transit", "Private transit and passenger ground"), ("In-house", "in-house", "In-house (own-account) transportation"),
        ("Households", "households", "Household vehicles"))},
}


def parse_mts(rows: list[dict[str, Any]], start: str = START) -> tuple[list[ObservationRecord], list[str]]:
    present = {k for r in rows for k in r}
    missing = sorted(set(MTS_COLUMNS) - present) if rows else sorted(MTS_COLUMNS)
    if "date" not in present or missing:
        raise SchemaDrift(f"Monthly Transportation Statistics: expected columns are missing: {missing or ['date']}")
    out: list[ObservationRecord] = []
    for r in sorted(rows, key=lambda x: x["date"]):
        period = r["date"][:7]
        if period < start:
            continue
        for col, (metric, etype, key, label, unit, scale) in MTS_COLUMNS.items():
            raw = r.get(col)
            if raw in (None, ""):
                continue  # not yet released for this month: simply no observation, never a zero
            out.append(ObservationRecord(metric=metric, entity_type=etype, entity_key=key, entity_label=label, period=period, period_type="month",
                                         value=round(float(raw) * scale, 4), unit=unit, coverage=f"United States; BTS Monthly Transportation Statistics field {col}"))
    return out, [f"Columns skipped because their unit is not documented in the published metadata: {', '.join(c for c in UNDOCUMENTED if c in present)}."]


def parse_tet(rows: list[dict[str, Any]], start: int = 2000) -> list[ObservationRecord]:
    out, seen = [], set()
    for r in rows:
        if not {"table", "measure", "metric", "year"} <= r.keys():
            raise SchemaDrift("Transportation Economic Trends: table/measure/metric/year fields are missing")
        k = (r["table"], r["measure"], r["metric"])
        if k not in TET_SERIES:
            continue
        seen.add(k)
        year = str(r["year"])[:4]
        if int(year) < start or r.get("value") in (None, "", "nan"):
            continue
        metric, etype, key, label, unit = TET_SERIES[k]
        out.append(ObservationRecord(metric=metric, entity_type=etype, entity_key=key, entity_label=label, period=year, value=round(float(r["value"]), 4), unit=unit,
                                     coverage=f"United States; Transportation Economic Trends table {r['table']}"))
    gone = set(TET_SERIES) - seen
    if gone:
        raise SchemaDrift(f"Transportation Economic Trends: series no longer present: {sorted(gone)}")
    return sorted(out, key=lambda o: (o.metric, o.entity_key, o.period))


def fetch_mts() -> Snapshot:
    with http_client() as c:
        rows = request_with_retry(c, "GET", MTS, params={"$limit": 5000, "$order": "date DESC"}).json()
        meta = request_with_retry(c, "GET", "https://data.bts.gov/api/views/crem-w557.json").json()
    recs, notes = parse_mts(rows)
    vintage = date.fromtimestamp(meta["rowsUpdatedAt"]).isoformat()
    return Snapshot(dataset="bts-monthly", adapter="bts-monthly", version_label=today().isoformat(), retrieved_at=today(), source_urls=[MTS], records=recs,
                    release_vintage=f"Rows updated {vintage}", notes=notes)


def fetch_tet() -> Snapshot:
    with http_client() as c:
        rows = request_with_retry(c, "GET", TET, params={"$limit": 5000, "$where": "table in('2.1','8.1')"}).json()
        meta = request_with_retry(c, "GET", "https://data.bts.gov/api/views/tcq5-4pgu.json").json()
    vintage = date.fromtimestamp(meta["rowsUpdatedAt"]).isoformat()
    return Snapshot(dataset="bts-tet", adapter="bts-tet", version_label=today().isoformat(), retrieved_at=today(), source_urls=[TET], records=parse_tet(rows),
                    release_vintage=f"Rows updated {vintage}", notes=["Final-demand measure: it counts purchases of transportation-related goods and services, including vehicles and fuel, not the output of NAICS 48-49."])
