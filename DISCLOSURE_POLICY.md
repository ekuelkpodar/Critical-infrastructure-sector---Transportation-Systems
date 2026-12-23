# Disclosure policy

The Atlas explains how transportation works without helping anyone find, track or attack a real part of it.

## Never published

- Locations of facilities, coordinates, addresses, real network layouts or route shapes
- Origin-to-destination tables, trip histories, tracking numbers or live vehicle positions
- Names or records of drivers, passengers, customers or agencies in the statistics
- Private rates, load-board logins, inventories, operating settings or security assessments
- Rankings of real routes, sites, hubs or companies by weakness
- Attack steps or control procedures

## What is allowed

- Published totals for the nation and states
- General teaching content, public rules and official case reports
- Fictional examples, always labeled

Public does not mean harmless. If a source mixes safe totals with sensitive detail, the Atlas loads only the totals.

## How the rules are enforced

| Point | Check | Where |
|---|---|---|
| Import | Rejects places finer than a state, unknown measures and wrong units. Freight pairs and agency rows are summed in memory and dropped | `services/ingestion` |
| Small groups | A state transit total is withheld when fewer than three agencies stand behind it (`ATLAS_MIN_CELL_SIZE`) | `disclosure.py` |
| Publishing | Only an administrator publishes. Private, restricted and rejected records can never be published | `publication.py` |
| Every public answer | Unpublished and private rows are removed before counting, paging, search, graph and export | `public_filter()` |
| Every response | Forbidden field names are removed again | `scrub()` |
| Assistant | Refuses target rankings, tracking, other people's records and dispatch clearance | `atlas_research/assistant.py` |
| CSV import | Refuses names, plates, phones, places and references that are not marked fictional | `apps/web/src/lib/loadcsv.ts` |
| Shared links | Hold public pages only. Private pages, uploads, answers and account details are refused | `routers/private.py` |

Tests for each rule are in `tests/api/test_core_rules.py`, `test_public_api.py`, `test_private_api.py` and `test_integrations.py`.

## Record classes

| Class | Public? |
|---|---|
| `public_educational`, `public_statistical` | Yes, once published |
| `synthetic` | Yes, once published, with a "fictional" label. It never appears in a factual chart |
| `private_organizational` | Owner only |
| `restricted`, `rejected` | Never |

## Taking something down

An administrator opens **Administration**, finds the record and withdraws it with a reason. It disappears from pages, search, the graph, exports and the assistant, and its old address answers 410. The audit log keeps who, when and why, without the private content. If the problem is a whole dataset, `uv run atlas rollback <dataset>` serves the previous version.

A copy that somebody already downloaded cannot be recalled. The evidence bundle lists withdrawn records so a reader can remove them.
