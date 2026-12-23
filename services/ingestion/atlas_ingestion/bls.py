"""Bureau of Labor Statistics adapters: QCEW annual averages (CSV slices), CES and OEWS (public API v1, keyless)."""
from __future__ import annotations

import csv
import io
from datetime import date
from typing import Any

from .core import ObservationRecord, SchemaDrift, Snapshot, http_client, request_with_retry, today
from .regions import STATE_FIPS

API = "https://api.bls.gov/publicAPI/v1/timeseries/data/"
QCEW = "https://data.bls.gov/cew/data/api/{year}/a/industry/{code}.csv"
NAICS = {"48_49": ("48-49", "Transportation and warehousing"), "481": ("481", "Air transportation"), "483": ("483", "Water transportation"),
         "484": ("484", "Truck transportation"), "485": ("485", "Transit and ground passenger transportation"), "486": ("486", "Pipeline transportation"),
         "487": ("487", "Scenic and sightseeing transportation"), "488": ("488", "Support activities for transportation"), "492": ("492", "Couriers and messengers"), "493": ("493", "Warehousing and storage")}
STATE_CODES = ("48_49", "484")   # only these two industries are kept by state
QCEW_FIELDS = {"annual_avg_estabs": ("establishments", "establishments"), "annual_avg_emplvl": ("employment", "jobs"), "avg_annual_pay": ("average-annual-pay", "current dollars per job"),
               "annual_avg_wkly_wage": ("average-weekly-wage", "current dollars per week")}
CES = {
    "CES4300000001": ("48-49", "Transportation and warehousing"), "CES4348100001": ("481", "Air transportation"), "CES4348200001": ("482", "Rail transportation"),
    "CES4348300001": ("483", "Water transportation"), "CES4348400001": ("484", "Truck transportation"), "CES4348500001": ("485", "Transit and ground passenger transportation"),
    "CES4348600001": ("486", "Pipeline transportation"), "CES4349200001": ("492", "Couriers and messengers"), "CES4349300001": ("493", "Warehousing and storage")}
SOC = {"533032": "Heavy and tractor-trailer truck drivers", "533033": "Light truck drivers", "533052": "Bus drivers, transit and intercity", "533051": "Bus drivers, school",
       "532011": "Airline pilots, copilots, and flight engineers", "532031": "Flight attendants", "532021": "Air traffic controllers", "534011": "Locomotive engineers",
       "534031": "Railroad conductors and yardmasters", "535011": "Sailors and marine oilers", "535021": "Captains, mates, and pilots of water vessels",
       "435032": "Dispatchers, except police, fire, and ambulance", "435052": "Postal service mail carriers", "435011": "Cargo and freight agents",
       "435071": "Shipping, receiving, and inventory clerks", "493011": "Aircraft mechanics and service technicians", "113071": "Transportation, storage, and distribution managers"}
OEWS_TYPES = {"01": ("occupation-employment", "jobs"), "13": ("occupation-median-wage", "current dollars per year")}


def parse_qcew(text: str, code: str) -> list[ObservationRecord]:
    rows = csv.DictReader(io.StringIO(text))
    need = {"area_fips", "own_code", "year", "disclosure_code"} | set(QCEW_FIELDS)
    if not rows.fieldnames or not need <= set(rows.fieldnames):
        raise SchemaDrift(f"QCEW {code}: expected columns are missing")
    naics, label = NAICS[code]
    out = []
    for r in rows:
        area = r["area_fips"]
        if r["own_code"] != "5" or not area.endswith("000"):
            continue
        region = "US" if area == "US000" else area[:2]
        if region != "US" and (region not in STATE_FIPS or code not in STATE_CODES):
            continue
        hidden = r["disclosure_code"].strip() == "N"
        for f, (metric, unit) in QCEW_FIELDS.items():
            withheld = hidden and f != "annual_avg_estabs"
            out.append(ObservationRecord(metric=metric, entity_type="industry", entity_key=f"naics:{naics}", entity_label=label, region_code=region, period=r["year"],
                                         value=None if withheld else float(r[f]), unit=unit, suppression_status="suppressed_by_source" if withheld else "none",
                                         coverage="Private ownership, jobs covered by unemployment insurance; by location of the establishment"))
    return out


def fetch_qcew(first: int = 2017, last: int = 2025) -> Snapshot:
    recs, urls = [], []
    with http_client(120) as c:
        for code in NAICS:
            for year in range(first, last + 1):
                url = QCEW.format(year=year, code=code)
                r = request_with_retry(c, "GET", url)
                urls.append(url)
                recs += parse_qcew(r.text, code)
    return Snapshot(dataset="bls-qcew", adapter="qcew", version_label=today().isoformat(), retrieved_at=today(), source_urls=urls, records=recs, release_vintage=f"Annual averages through {last}",
                    notes=["Private ownership only: the U.S. Postal Service, public transit agencies and highway departments are outside this series. Self-employed owner-operators are not covered.",
                           "Rail transportation (NAICS 482) is left out: most railroad workers are covered by a separate federal system, so the QCEW count is not meaningful for rail."])


def _api(series: list[str], first: int, last: int) -> dict[str, Any]:
    with http_client(60) as c:
        payload = request_with_retry(c, "POST", API, json={"seriesid": series, "startyear": str(first), "endyear": str(last)}).json()
    if payload.get("status") != "REQUEST_SUCCEEDED":
        raise RuntimeError(f"BLS API did not succeed: {payload.get('status')} {payload.get('message')}")
    return payload


def _points(payload: dict):
    for s in payload.get("Results", {}).get("series", []):
        for d in s.get("data", []):
            yield s["seriesID"], d, "; ".join(f.get("text", "") for f in d.get("footnotes", []) if f and f.get("text"))[:60] or None


def parse_ces(payload: dict) -> list[ObservationRecord]:
    out = []
    for sid, d, flag in _points(payload):
        if sid not in CES or not d["period"].startswith("M") or d["period"] == "M13":
            continue
        naics, label = CES[sid]
        missing = d["value"].strip() in ("", "-")
        out.append(ObservationRecord(metric="employment-monthly", entity_type="industry", entity_key=f"naics:{naics}", entity_label=label, period=f"{d['year']}-{d['period'][1:]}", period_type="month",
                                     value=None if missing else round(float(d["value"]) * 1000), unit="jobs", suppression_status="not_available" if missing else "none", quality_flag=flag,
                                     coverage=f"BLS series {sid}: all employees, seasonally adjusted, nonfarm payroll"))
    return sorted(out, key=lambda o: (o.entity_key, o.period))


def parse_oews(payload: dict) -> list[ObservationRecord]:
    out = []
    for sid, d, flag in _points(payload):
        soc, dt = sid[-8:-2], sid[-2:]
        if soc not in SOC or dt not in OEWS_TYPES or d["period"] != "A01":
            continue
        metric, unit = OEWS_TYPES[dt]
        missing = not d["value"].strip().replace(".", "").isdigit()
        out.append(ObservationRecord(metric=metric, entity_type="occupation", entity_key=f"soc:{soc[:2]}-{soc[2:]}", entity_label=SOC[soc], period=d["year"], value=None if missing else float(d["value"]), unit=unit,
                                     suppression_status="not_available" if missing else "none", quality_flag=flag, coverage="All industries, May reference period; excludes the self-employed"))
    return out


def fetch_ces() -> Snapshot:
    end = date.today().year
    return Snapshot(dataset="bls-ces", adapter="ces", version_label=today().isoformat(), retrieved_at=today(), source_urls=[API], records=parse_ces(_api(list(CES), end - 9, end)),
                    release_vintage="Current release at retrieval", notes=["Converted from thousands to jobs. The two latest months are preliminary."])


def fetch_oews() -> Snapshot:
    end, recs = date.today().year, []
    ids = [f"OEUN0000000000000{soc}{dt}" for soc in SOC for dt in OEWS_TYPES]
    for i in range(0, len(ids), 25):
        recs += parse_oews(_api(ids[i:i + 25], end - 3, end))
    if not recs:
        raise SchemaDrift("OEWS: no occupation values were returned")
    return Snapshot(dataset="bls-oews", adapter="oews", version_label=today().isoformat(), retrieved_at=today(), source_urls=[API], records=recs,
                    release_vintage=f"May {max(r.period for r in recs)}", notes=["Published for one year at a time; OEWS estimates are not designed for year-to-year comparison."])
