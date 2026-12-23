"""Federal Transit Administration, National Transit Database adapter (Socrata, keyless).

The server is asked for aggregates (by mode, state and month); agency rows are never downloaded or stored.
State cells backed by fewer than the platform's minimum number of agencies are withheld by the platform.
"""
from __future__ import annotations

from datetime import date
from typing import Any

from sector_core.settings import get_settings

from .core import ObservationRecord, SchemaDrift, Snapshot, http_client, request_with_retry, today
from .regions import STATE_FIPS

ANNUAL = "https://data.transportation.gov/resource/ekg5-frzt.json"
MONTHLY = "https://data.transportation.gov/resource/8bui-9xvu.json"
FIELDS = {"unlinked_passenger_trips": ("transit-boardings", "unlinked passenger trips"), "passenger_miles": ("transit-passenger-miles", "passenger-miles"),
          "vehicle_revenue_miles": ("transit-vehicle-revenue-miles", "vehicle revenue miles"), "vehicle_revenue_hours": ("transit-vehicle-revenue-hours", "vehicle revenue hours"),
          "total_operating_expenses": ("transit-operating-expenses", "current dollars"), "fare_revenues_earned": ("transit-fare-revenue", "current dollars")}
GROUPS = {"Bus": ("bus", "Bus modes (includes demand response)"), "Rail": ("rail", "Rail modes"), "Ferry": ("ferry", "Ferryboat"), "Other": ("other", "Other modes")}
ABBREV = {ab: f for f, (ab, _, _) in STATE_FIPS.items()}
_SUMS = ",".join(f"sum({f}) as {f}" for f in FIELDS)


def _row_records(r: dict[str, Any], key: str, label: str, region: str, note: str | None, agencies: int, min_cell: int) -> list[ObservationRecord]:
    out = []
    for f, (metric, unit) in FIELDS.items():
        raw = r.get(f)
        hide = region != "US" and agencies < min_cell
        out.append(ObservationRecord(
            metric=metric, entity_type="mode", entity_key=key, entity_label=label, region_code=region, period=str(r["report_year"]), period_type="year",
            value=None if hide or raw in (None, "") else float(raw), unit=unit,
            suppression_status="suppressed_by_platform" if hide else ("not_available" if raw in (None, "") else "none"),
            quality_flag="full reporters only" if f == "passenger_miles" else None, note=note,
            coverage="NTD report year (each agency's own fiscal year)" + ("; agencies headquartered in this state, all service counted here" if region != "US" else "; all reporting agencies, including territories")))
    return out


def parse_annual(by_mode: list[dict], national: list[dict], by_state: list[dict], min_cell: int) -> tuple[list[ObservationRecord], list[str]]:
    for name, rows, need in (("by mode", by_mode, {"mode", "mode_name"}), ("national", national, set()), ("by state", by_state, {"state", "agencies"})):
        if not rows or not ({"report_year"} | need | {"unlinked_passenger_trips"}) <= rows[0].keys():
            raise SchemaDrift(f"NTD annual metrics ({name}): expected fields are missing")
    recs: list[ObservationRecord] = []
    for r in national:
        recs += _row_records(r, "ntd:total", "All transit modes", "US", None, 10**6, min_cell)
    for r in by_mode:
        recs += _row_records(r, f"ntd:{r['mode'].lower()}", r["mode_name"], "US", None, 10**6, min_cell)
    outside = set()
    for r in by_state:
        fips = ABBREV.get(r.get("state", ""))
        if fips is None:
            outside.add(r.get("state") or "blank")
            continue
        n = int(r["agencies"])
        recs += _row_records(r, "ntd:total", "All transit modes", fips, f"{n} reporting agencies" if n >= min_cell else "Withheld: too few reporting agencies", n, min_cell)
    return recs, [f"Jurisdictions outside the 50 states and D.C. are in the national total but have no state row: {', '.join(sorted(outside))}."] if outside else []


def parse_monthly(rows: list[dict]) -> list[ObservationRecord]:
    if not rows or not {"date", "_3_mode", "upt"} <= rows[0].keys():
        raise SchemaDrift("NTD monthly ridership: expected fields are missing")
    out, totals = [], {}
    for r in rows:
        if r.get("upt") in (None, ""):
            continue  # month not reported yet
        period = r["date"][:7]
        slug, label = GROUPS.get(r["_3_mode"], ("other", "Other modes"))
        totals[period] = totals.get(period, 0.0) + float(r["upt"])
        out.append(ObservationRecord(metric="transit-boardings-monthly", entity_type="mode", entity_key=f"ntdgroup:{slug}", entity_label=label, period=period, period_type="month",
                                     value=float(r["upt"]), unit="unlinked passenger trips", quality_flag="includes FTA estimates", coverage="Monthly module, adjusted and estimated release"))
    out += [ObservationRecord(metric="transit-boardings-monthly", entity_type="mode", entity_key="ntdgroup:total", entity_label="All transit modes", period=p, period_type="month", value=v,
                              unit="unlinked passenger trips", quality_flag="includes FTA estimates", coverage="Sum of the mode groups in the monthly module") for p, v in totals.items()]
    return sorted(out, key=lambda o: (o.entity_key, o.period))


def _vintage(c, dataset: str) -> str:
    meta = request_with_retry(c, "GET", f"https://data.transportation.gov/api/views/{dataset}.json").json()
    return f"Rows updated {date.fromtimestamp(meta['rowsUpdatedAt']).isoformat()}"


def fetch_annual() -> Snapshot:
    with http_client() as c:
        def q(select: str, group: str) -> list[dict]:
            return request_with_retry(c, "GET", ANNUAL, params={"$select": f"{select},{_SUMS}", "$group": group, "$order": group, "$limit": 5000}).json()
        by_mode, national = q("report_year,mode,mode_name", "report_year,mode,mode_name"), q("report_year", "report_year")
        by_state = q("report_year,state,count(distinct ntd_id) as agencies", "report_year,state")
        vintage = _vintage(c, "ekg5-frzt")
    recs, notes = parse_annual(by_mode, national, by_state, get_settings().min_cell_size)
    return Snapshot(dataset="fta-ntd-annual", adapter="fta-annual", version_label=today().isoformat(), retrieved_at=today(), source_urls=[ANNUAL], records=recs, release_vintage=vintage,
                    notes=notes + ["The service returned sums; no agency record was downloaded. Passenger-miles are reported by full reporters only, so the ratio of passenger-miles to boardings is not an average trip length."])


def fetch_monthly() -> Snapshot:
    with http_client() as c:
        rows = request_with_retry(c, "GET", MONTHLY, params={"$select": "date,_3_mode,sum(upt) as upt", "$group": "date,_3_mode", "$where": "date>='2015-01-01'", "$limit": 5000}).json()
        vintage = _vintage(c, "8bui-9xvu")
    return Snapshot(dataset="fta-ntd-monthly", adapter="fta-monthly", version_label=today().isoformat(), retrieved_at=today(), source_urls=[MONTHLY], records=parse_monthly(rows), release_vintage=vintage,
                    notes=["National sums by FTA mode group; agency rows were not downloaded."])
