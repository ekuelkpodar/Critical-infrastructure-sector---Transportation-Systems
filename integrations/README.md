# Partner files

The Atlas writes plain files that four partner tools can read. **It never calls a partner service, and it changes nothing in a partner repository.**

```bash
uv run atlas export-partners                         # rewrites integrations/fixtures/
uv run pytest tests/api/test_integrations.py         # contract tests against the committed files
```

## Status

"Read by partner code" means the partner's own reader or validator, at the commit shown, accepted the file on this machine. It does not mean that a running partner service has used it.

| Partner | Files | Contents | Commit inspected | Read by partner code | Live integration |
|---|---|---|---|---|---|
| Network Dynamics Engine | `network-dynamics-engine/shipment-roles.edgelist`, `shipment-events.csv` | **Fictional.** Seven roles and eleven events of one shipment | `1588dfdc8406` | Yes: `usde.ingestion.read` | **Pending** |
| MarketAnalytics360 | `marketanalytics360/global_series.csv`, `global_observations.csv` | Published totals: freight by mode, and monthly fuel prices | `366a312c3ab8` | **Not run.** Columns match its own fixture, but its loader needs PostgreSQL and a dataset registry entry | **Pending** |
| AEGIS-T2A | `aegis-t2a/approval-requests.json` | **Fictional.** Three administrative requests that ask for a person's approval | `271d4cf1ea6e` | Yes: `ApprovalRequestCreate` | **Pending** |
| Autonomous Cyber Defense | `autonomous-cyber-defense/compliance-import.json` | 53 defensive controls and 32 rules or guides. Proposed and superseded documents are left out | `bacf0db67c2d` | Yes: `ComplianceImport` | **Pending** |

## What stays out

No names, account numbers, plates, locations, routes, tracking numbers or credentials. `test_partner_files_hold_no_forbidden_fields_or_secrets` checks this.

An AEGIS request is only a request. Nothing here approves a payment, a dispatch or a change.

## Fictional dispatch examples (CSV)

The [Dispatch Workbench](../apps/web/src/app/dispatch) reads this format in the browser. The file is never uploaded. Download the template from the page.

| Column | Required | Meaning | Rule |
|---|---|---|---|
| `load_ref` | yes | Made-up reference | Starts with `FICTIONAL-`; no duplicates |
| `distance_unit` | yes | Unit for both mileage columns | Only `mile`; convert first |
| `currency` | yes | Currency of every amount | `USD` |
| `offered_revenue` | yes | Amount offered | Exact decimal |
| `loaded_miles` | yes | Distance with cargo | Not negative |
| `empty_miles` | yes | Distance to reach the load | Not negative |
| `variable_cost_per_mile` | no | Cost that grows with distance | Exact decimal |
| `fixed_allocation` | no | This load's share of bills that come anyway | Exact decimal |
| `fuel_surcharge` | no | Surcharge amount | Exact decimal |
| `surcharge_included` | if there is a surcharge | Is the surcharge already inside the offer? | `yes` or `no` |
| `adjustment` | no | Later correction; may be negative | Needs a reason |
| `adjustment_reason` | no | Why the amount changed | Text |

Limits: 100 KB and 200 rows. If one cell is wrong, nothing is imported and every problem is listed. Unknown columns, formulas and real-looking references are refused.

## Evidence bundle

`uv run atlas export-evidence` writes `exports/transportation-evidence.json` (schema 1.0.0). Each record has a stable ID, measure, mode definition, source edition, unit, geography, period, price basis and kind: `observation`, `modeled_estimate` or `projection`. The file carries a checksum. `scripts/georgia_comparison.py` reads it with the Python standard library alone and refuses a changed file.
