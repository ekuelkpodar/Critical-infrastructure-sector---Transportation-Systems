# Data sources

_Generated from the source registry by `scripts/generate_data_docs.py`; edit `data/seeds/sources.yaml`, not this file._

Every statistic and every content record in the Atlas cites one or more of the sources below. A source being listed does **not** mean all of its data is loaded: the **Datasets** table shows exactly what is in the database, and the status column is the truth about coverage.

## Datasets

| Dataset | Source | Status | Version (retrieved) | Rows | Update frequency | Coverage | Limitations |
|---|---|---|---|---|---|---|---|
| **Current Employment Statistics, transportation and warehousing** (`bls-ces`) | BLS Public Data API (CES and OEWS) | Loaded | 2026-12-23 | 1,071 | Monthly | United States, monthly | The two latest months are preliminary. Excludes the self-employed. |
| **FAF5.7.1 national and state margins** (`faf5-margins`) | Freight Analysis Framework 5 | Loaded | 5.7.1-2026-12-23 | 2,794 | New editions about yearly; new base year every five years | United States and states, 2017-2024, with projections to 2050 | Years after 2017 are modeled estimates. Import and export flows cover only the domestic portion. FAF's 'multiple modes and mail' is its own category and is not the federal seven-mode list. Editions with different base years must not be joined into one trend. |
| **Monthly Transportation Statistics (selected national series)** (`bts-monthly`) | Monthly Transportation Statistics | Loaded | 2026-12-23 | 1,778 | Monthly | United States, monthly from January 2015 | Recent months are blank until the original publisher releases them. Series start and stop at different dates. |
| **Monthly transit boardings by mode group** (`fta-ntd-monthly`) | NTD Complete Monthly Ridership (with adjustments and estimates) | Loaded | 2026-12-23 | 568 | Monthly | United States, monthly from January 2015 | Includes FTA estimates for agencies that report late or report annually. |
| **National Transit Database annual metrics (aggregated)** (`fta-ntd-annual`) | NTD Annual Data Metrics | Loaded | 2026-12-23 | 1,674 | Annual | Report years 2022-2025 | Report years follow each agency's own fiscal year. State means the state of the agency's headquarters, so a multi-state agency's service sits in one place. Passenger-miles come from full reporters only. |
| **Occupational Employment and Wage Statistics, selected occupations** (`bls-oews`) | BLS Public Data API (CES and OEWS) | Loaded | 2026-12-23 | 34 | Annual | United States, May 2025 | Not designed for year-to-year comparison. Excludes the self-employed, which matters for truck drivers. |
| **Postal Facts, fiscal year 2025** (`usps-size-scope`) | Postal Facts: size and scope | Loaded | 2026-12-23 | 4 | Annual | United States, fiscal year 2025 | Covers the U.S. Postal Service only. It says nothing about parcels carried by private companies. |
| **QCEW annual averages, NAICS 48-49 and subsectors** (`bls-qcew`) | Quarterly Census of Employment and Wages | Loaded | 2026-12-23 | 4,032 | Quarterly, with annual averages | National by subsector; states for 48-49 and truck transportation; 2017-2025 | Leaves out self-employed owner-operators, the Postal Service, public transit agencies and highway departments. Rail is left out here because most railroad workers are covered by a separate federal system. |
| **Transportation Economic Trends (tables 2.1 and 8.1)** (`bts-tet`) | Transportation Economic Trends | Loaded | 2026-12-23 | 312 | Annual | United States, annual from 2000 | Final demand counts purchases of vehicles, fuel, travel and construction. It is not the output of NAICS 48-49. Capital stock is current-cost and net of depreciation. |
| **Transportation research metadata** (`openalex-transportation-works`) | OpenAlex | Loaded | 2026-12-23 | 104 | On refresh | Works published since 2005 | Inclusion is automated and is not an endorsement. Citation counts reflect attention, not quality. |
| **Transportation share of U.S. greenhouse gas emissions** (`epa-transport-ghg`) | Fast facts on transportation greenhouse gas emissions | Loaded | 2026-12-23 | 7 | Irregular | United States, 2022 | National shares of tailpipe-type emissions by source. They are not intensity factors and cannot be used to estimate one shipment or one trip. |

## How to refresh a dataset

```bash
uv run atlas ingest <adapter> --dry-run      # download and show what would change; writes nothing
uv run atlas ingest <adapter>                # store a new snapshot and queue it as validated
uv run atlas review list                     # see the review queue
uv run atlas review approve <id>             # publish (administrator action; also available at /admin)
uv run atlas rollback <dataset>              # serve the previous published version again
```

Adapters: `faf5`, `bts-monthly`, `bts-tet`, `fta-annual`, `fta-monthly`, `qcew`, `ces`, `oews`, `openalex`. None needs a paid key. Postal Facts and EPA shares are transcribed by hand in `data/seeds/manual_observations.yaml`. Snapshots are written to `data/seeds/snapshots/<dataset>/<date>.json` so a clone can be seeded without network access. Raw downloads go to `data/raw/` (git-ignored). The Freight Analysis Framework file is reduced to national and state margins in memory, and transit agency reports are summed by state; origin-destination pairs and agency rows are never stored.

## Source registry

| Source | Publisher | Licence or terms | Access | Used for |
|---|---|---|---|---|
| Applied Insight editorial synthesis | Applied Insight | Educational use | editorial | Written for this Atlas. Labelled editorial wherever it is used and never presented as a statistic. |
| Applied Insight synthetic teaching scenarios | Applied Insight | Educational use | synthetic | Fictional quantities used only in labs and worked examples. |
| [Freight rail facts and figures](https://www.aar.org/freight-rail-facts-figures/) | Association of American Railroads | Cited with attribution | web | Trade association; useful for definitions but it represents the railroads. |
| [Bureau International des Containers](https://www.bic-code.org/) | BIC | Cited with attribution | web | — |
| [Monthly Transportation Statistics](https://data.bts.gov/Research-and-Statistics/Monthly-Transportation-Statistics/crem-w557) | Bureau of Transportation Statistics | Public domain (U.S. Government) | open-data API | — |
| [Transportation Economic Trends](https://data.bts.gov/Research-and-Statistics/Transportation-Economic-Trends-TET-data/tcq5-4pgu) | Bureau of Transportation Statistics | Public domain (U.S. Government) | open-data API | — |
| [49 U.S.C. 13102, Definitions](https://www.law.cornell.edu/uscode/text/49/13102) | Cornell Legal Information Institute (text of the U.S. Code) | U.S. Government work (statutory text) | web | — |
| [#StopRansomware Guide](https://www.cisa.gov/stopransomware/ransomware-guide) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Chemical Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/chemical-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Commercial Facilities Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/commercial-facilities-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Communications Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/communications-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Critical Infrastructure Sectors](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Critical Manufacturing Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/critical-manufacturing-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Cross-Sector Cybersecurity Performance Goals](https://www.cisa.gov/cross-sector-cybersecurity-performance-goals) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Dams Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/dams-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Defense Industrial Base Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/defense-industrial-base-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Emergency Services Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/emergency-services-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Energy Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/energy-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Financial Services Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/financial-services-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Food and Agriculture Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/food-and-agriculture-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Government Services and Facilities Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/government-facilities-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Healthcare and Public Health Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/healthcare-and-public-health-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Information Technology Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/information-technology-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Known Exploited Vulnerabilities Catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Nuclear Reactors, Materials, and Waste Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/nuclear-reactors-materials-and-waste-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Software bill of materials](https://www.cisa.gov/topics/information-communications-technology-supply-chain-security/sbom) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Tabletop exercise packages](https://www.cisa.gov/resources-tools/services/cisa-tabletop-exercise-packages) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Transportation Systems Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/transportation-systems-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | Source of the seven-mode sector definition and of the DHS and DOT co-lead roles. |
| [Water and Wastewater Systems Sector](https://www.cisa.gov/topics/critical-infrastructure-security-and-resilience/critical-infrastructure-sectors/water-and-wastewater-sector) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [Widespread IT outage due to CrowdStrike update (alert)](https://www.cisa.gov/news-events/alerts/2024/07/19/widespread-it-outage-due-crowdstrike-update) | Cybersecurity and Infrastructure Security Agency | U.S. Government work | web | — |
| [PSA I-041224: smishing scam regarding road toll debt](https://www.ic3.gov/PSA/2024/PSA240412) | FBI Internet Crime Complaint Center | U.S. Government work | web | — |
| [Air traffic by the numbers](https://www.faa.gov/air_traffic/by_the_numbers) | Federal Aviation Administration | U.S. Government work | web | — |
| [FAA NOTAM statement (January 2023)](https://www.faa.gov/newsroom/faa-notam-statement) | Federal Aviation Administration | U.S. Government work | web | — |
| [Passenger and all-cargo statistics](https://www.faa.gov/airports/planning_capacity/passenger_allcargo_stats) | Federal Aviation Administration | U.S. Government work | web | — |
| [Safety Management System](https://www.faa.gov/about/initiatives/sms) | Federal Aviation Administration | U.S. Government work | web | — |
| [NTD Annual Data Metrics](https://data.transportation.gov/Public-Transit/2022-2025-NTD-Annual-Data-Metrics/ekg5-frzt) | Federal Transit Administration | Public domain (U.S. Government) | open-data API | — |
| [NTD Complete Monthly Ridership (with adjustments and estimates)](https://data.transportation.gov/Public-Transit/Complete-Monthly-Ridership-with-Adjustments-and-Es/8bui-9xvu) | Federal Transit Administration | Public domain (U.S. Government) | open-data API | — |
| [Infrastructure Investment and Jobs Act, Public Law 117-58](https://www.govinfo.gov/content/pkg/PLAW-117publ58/html/PLAW-117publ58.htm) | Government Publishing Office | U.S. Government work | web | — |
| [National Security Memorandum on Critical Infrastructure Security and Resilience (NSM-22)](https://www.govinfo.gov/content/pkg/DCPD-202400358/html/DCPD-202400358.htm) | Government Publishing Office | U.S. Government work | web | — |
| [Container safety](https://www.imo.org/en/ourwork/safety/pages/containers-default.aspx) | International Maritime Organization | Cited with attribution | web | — |
| [Verification of the gross mass of a packed container](https://www.imo.org/en/ourwork/safety/pages/verification-of-the-gross-mass.aspx) | International Maritime Organization | Cited with attribution | web | — |
| [General Transit Feed Specification overview](https://gtfs.org/documentation/overview/) | MobilityData | Cited with attribution | web | — |
| [Cybersecurity Framework (CSF) 2.0, NIST CSWP 29](https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST Handbook 44](https://www.nist.gov/pml/owm/nist-handbook-44-current-edition) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST Privacy Framework](https://www.nist.gov/privacy-framework) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-161 Rev. 1, Supply Chain Risk Management](https://csrc.nist.gov/pubs/sp/800/161/r1/upd1/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-184, Cybersecurity Event Recovery](https://csrc.nist.gov/pubs/sp/800/184/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-34 Rev. 1, Contingency Planning Guide](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-61 Rev. 3, Incident Response Recommendations](https://csrc.nist.gov/pubs/sp/800/61/r3/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-63-4, Digital Identity Guidelines](https://pages.nist.gov/800-63-4/) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-82 Rev. 3, Operational Technology Security](https://csrc.nist.gov/pubs/sp/800/82/r3/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST SP 800-84, Test, Training and Exercise Programs](https://csrc.nist.gov/pubs/sp/800/84/final) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NIST Technical Note 1297, expressing measurement uncertainty](https://www.nist.gov/pml/nist-technical-note-1297) | National Institute of Standards and Technology | U.S. Government work | web | — |
| [NTSB DCA24MM031, contact of the containership Dali with the Francis Scott Key Bridge](https://www.ntsb.gov/investigations/Pages/DCA24MM031.aspx) | National Transportation Safety Board | U.S. Government work | web | — |
| [NTSB HWY22MH003, Fern Hollow Bridge collapse](https://www.ntsb.gov/investigations/Pages/HWY22MH003.aspx) | National Transportation Safety Board | U.S. Government work | web | — |
| [NTSB RRD22LR001, Metrorail derailment near Rosslyn](https://www.ntsb.gov/investigations/Pages/RRD22LR001.aspx) | National Transportation Safety Board | U.S. Government work | web | — |
| [NTSB RRD23MR005, East Palestine derailment](https://www.ntsb.gov/investigations/Pages/RRD23MR005.aspx) | National Transportation Safety Board | U.S. Government work | web | — |
| [O*NET 43-5032.00, Dispatchers, Except Police, Fire, and Ambulance](https://www.onetonline.org/link/summary/43-5032.00) | O*NET OnLine (U.S. Department of Labor) | CC BY 4.0 | web | — |
| [O*NET 53-3032.00, Heavy and Tractor-Trailer Truck Drivers](https://www.onetonline.org/link/summary/53-3032.00) | O*NET OnLine (U.S. Department of Labor) | CC BY 4.0 | web | — |
| [FAF5 User Guide](https://faf.ornl.gov/faf5/data/FAF5%20User%20Guide.pdf) | Oak Ridge National Laboratory | U.S. Government work | web | — |
| [Freight Analysis Framework 5](https://faf.ornl.gov/faf5/) | Oak Ridge National Laboratory with BTS and FHWA | U.S. Government work | bulk download | — |
| [Federal Register](https://www.federalregister.gov/) | Office of the Federal Register | U.S. Government work | API | — |
| [Code of Federal Regulations, title 14](https://www.ecfr.gov/current/title-14) | Office of the Federal Register, eCFR | U.S. Government work | API | Part titles and quoted sections checked through the eCFR API; the web pages ask automated clients to request access. |
| [Code of Federal Regulations, title 33](https://www.ecfr.gov/current/title-33) | Office of the Federal Register, eCFR | U.S. Government work | API | — |
| [Code of Federal Regulations, title 39](https://www.ecfr.gov/current/title-39) | Office of the Federal Register, eCFR | U.S. Government work | API | — |
| [Code of Federal Regulations, title 46](https://www.ecfr.gov/current/title-46) | Office of the Federal Register, eCFR | U.S. Government work | API | — |
| [Code of Federal Regulations, title 49](https://www.ecfr.gov/current/title-49) | Office of the Federal Register, eCFR | U.S. Government work | API | — |
| [OpenAlex](https://openalex.org/) | OurResearch | CC0 | API | — |
| [About the Postal Regulatory Commission](https://www.prc.gov/about) | Postal Regulatory Commission | U.S. Government work | web | — |
| [PRC press releases](https://www.prc.gov/press-releases) | Postal Regulatory Commission | U.S. Government work | web | — |
| [Business continuity planning](https://www.ready.gov/business/emergency-plans/continuity-planning) | Ready.gov (U.S. Department of Homeland Security) | U.S. Government work | web | — |
| [Update on SFMTA ransomware attack](https://www.sfmta.com/blog/update-sfmta-ransomware-attack) | San Francisco Municipal Transportation Agency | Cited with attribution | web | — |
| [Carload Waybill Sample](https://www.stb.gov/reports-data/waybill/) | Surface Transportation Board | U.S. Government work | web | — |
| [STB economic data](https://www.stb.gov/reports-data/economic-data/) | Surface Transportation Board | U.S. Government work | web | — |
| [Surface Transportation Board](https://www.stb.gov/) | Surface Transportation Board | U.S. Government work | web | — |
| [Presidential Policy Directive 21](https://obamawhitehouse.archives.gov/the-press-office/2013/02/12/presidential-policy-directive-critical-infrastructure-security-and-resil) | The White House (archived) | U.S. Government work | web | — |
| [Security directives and emergency amendments](https://www.tsa.gov/sd-and-ea) | Transportation Security Administration | U.S. Government work | web | — |
| [Surface transportation cybersecurity toolkit](https://www.tsa.gov/for-industry/surface-transportation-cybersecurity-toolkit) | Transportation Security Administration | U.S. Government work | web | — |
| [Surface transportation resources](https://www.tsa.gov/for-industry/resources) | Transportation Security Administration | U.S. Government work | web | — |
| [ADA accessibility guidelines for transportation vehicles](https://www.access-board.gov/ada/vehicles/) | U.S. Access Board | U.S. Government work | web | — |
| [Public right-of-way accessibility guidelines](https://www.access-board.gov/prowag/) | U.S. Access Board | U.S. Government work | web | — |
| [GDP by industry](https://www.bea.gov/data/gdp/gdp-industry) | U.S. Bureau of Economic Analysis | U.S. Government work | web | — |
| [BLS Public Data API (CES and OEWS)](https://api.bls.gov/publicAPI/v1/timeseries/data/) | U.S. Bureau of Labor Statistics | Public domain (U.S. Government) | API | — |
| [Quarterly Census of Employment and Wages](https://data.bls.gov/cew/data/api/2025/a/industry/48_49.csv) | U.S. Bureau of Labor Statistics | Public domain (U.S. Government) | CSV data slices | The program's overview page on www.bls.gov refuses automated clients; the data service itself is open. |
| [2022 North American Industry Classification System](https://www.census.gov/naics/?input=48&year=2022&details=48) | U.S. Census Bureau | U.S. Government work | web | — |
| [Commodity Flow Survey](https://www.census.gov/programs-surveys/cfs.html) | U.S. Census Bureau | U.S. Government work | web | — |
| [Commuting (Journey to Work)](https://www.census.gov/topics/employment/commuting.html) | U.S. Census Bureau | U.S. Government work | web | — |
| [International Trade program](https://www.census.gov/foreign-trade/index.html) | U.S. Census Bureau | U.S. Government work | web | — |
| [Vehicle Inventory and Use Survey](https://www.census.gov/programs-surveys/vius.html) | U.S. Census Bureau | U.S. Government work | web | — |
| [Colonial Pipeline cyber incident](https://www.energy.gov/ceser/colonial-pipeline-cyber-incident) | U.S. Department of Energy | U.S. Government work | web | — |
| [ADA: state and local governments](https://www.ada.gov/topics/title-ii/) | U.S. Department of Justice | U.S. Government work | web | — |
| [Fast facts on transportation greenhouse gas emissions](https://www.epa.gov/greenvehicles/fast-facts-transportation-greenhouse-gas-emissions) | U.S. Environmental Protection Agency | U.S. Government work | web | — |
| [GHG emission factors hub](https://www.epa.gov/climateleadership/ghg-emission-factors-hub) | U.S. Environmental Protection Agency | U.S. Government work | web | — |
| [SmartWay program](https://www.epa.gov/smartway) | U.S. Environmental Protection Agency | U.S. Government work | web | — |
| [Domestic Mail Manual](https://pe.usps.com/text/dmm300/dmm300_landing.htm) | U.S. Postal Service | Facts cited; text and marks are USPS copyright | web | — |
| [Postal Facts: one day in the Postal Service](https://facts.usps.com/one-day/) | U.S. Postal Service | Facts cited; text and marks are USPS copyright | web | — |
| [Postal Facts: size and scope](https://facts.usps.com/size-and-scope/) | U.S. Postal Service | Facts cited; text and marks are USPS copyright | web | — |
| [USPS financials](https://about.usps.com/what/financials/) | U.S. Postal Service | Facts cited; text and marks are USPS copyright | web | — |
