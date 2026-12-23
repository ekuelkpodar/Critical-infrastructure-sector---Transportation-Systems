# Transportation Systems Intelligence Atlas

**How many trips does it take to deliver one shipment?** This is a working web app about how goods and people move in the United States, and how to count that movement without counting it twice.

Applied Insight · Transportation Systems · Sector 15 of the 16 U.S. critical infrastructure sectors

It is **not** a route finder, a load board, a facility directory or a compliance service. It holds no locations of facilities, no routes, no company rankings and no personal records. See [DISCLOSURE_POLICY.md](DISCLOSURE_POLICY.md).

![Home page: one shipment, dated national measures and seven modes](docs/screenshots/home.png)

## Start it

You need [uv](https://docs.astral.sh/uv/), Node 22 and pnpm. You do not need an account, a key or Docker.

```bash
pnpm run setup    # install, create the database, load the committed data
pnpm dev:api      # terminal 1: API on http://127.0.0.1:8000
pnpm dev:web      # terminal 2: web app on http://localhost:3000
```

Setup downloads packages once. After that, the app runs without internet access.

| Open this | To do this |
|---|---|
| `/` | Start with one question and today's national measures |
| `/freight` | Follow 12 tons through three trips. It is still 12 tons |
| `/passengers` | See why four people can make eight boardings |
| `/dispatch` | Find out why a lower-paying load can leave more money |
| `/atlas` | Compare Georgia with another state or the country |
| `/continuity/tabletop` | Practice a records outage |
| `/reports` | Build and print a cited brief |
| `/sectors/transportation-systems` | The stable sector address. Every page also works under it |
| `http://127.0.0.1:8000/api/docs` | Browse the API |

![Follow a Load: step five of eleven](docs/screenshots/freight-journey.png)

More pictures are in the [static tour](docs/index.html). The tour is a set of screenshots, not the live app.

## What is inside

These counts were measured from the database.

| Content | Count |
|---|---|
| Transportation modes | 7 |
| Encyclopedia entries | 62 |
| Glossary terms | 54 |
| Rules and guidance documents, each with a legal status | 35 |
| Defensive controls (NIST CSF 2.0) and threat topics | 53 and 12 |
| Historical cases | 10 |
| Courses, lessons and quiz questions | 24, 48 and 72 |
| Self-check questions | 52, in 13 areas |
| Labs with fictional numbers | 4 |
| Statistical measures and observations | 38 and 12,274 |
| Research papers (metadata only) | 104 |
| Knowledge graph | 521 nodes and 1,306 links |

The teaching text was written for this project and checked against the cited sources by its author. **No outside subject expert has reviewed it.**

### Data loaded

Freight Analysis Framework 5.7.1 · BTS monthly statistics · BTS Transportation Economic Trends · FTA National Transit Database (annual and monthly) · BLS QCEW, CES and OEWS · USPS Postal Facts · EPA emissions shares · OpenAlex. Editions, limits and row counts are in [DATA_SOURCES.md](DATA_SOURCES.md).

### Data not loaded

These show as "not available" in the app, with the reason. They are never shown as zero.

- Pipeline mileage, waterborne tonnage and container counts, private parcel volume, intercity rail passengers
- FAF6. The app uses FAF5 and refuses to join the two editions into one trend

## Commands

| Command | What it does |
|---|---|
| `pnpm test:api` | API, accounting, parser, permission and migration tests |
| `pnpm test:web` | Web unit tests |
| `pnpm build && pnpm test:e2e` | Browser, keyboard, mobile and accessibility tests |
| `pnpm typecheck` · `uv run ruff check .` | Static checks |
| `pnpm types:generate` | Rebuild the TypeScript API types |
| `uv run atlas ingest faf5 --dry-run` | See what a data refresh would change, without writing |
| `uv run atlas rollback faf5-margins` | Go back to the previous published version |
| `uv run atlas export-evidence` | Write the evidence bundle |
| `python3 scripts/georgia_comparison.py exports/transportation-evidence.json --out exports/georgia-comparison.md` | Compare Georgia with the country, offline |

Normal tests use committed files, so an agency website being down cannot break them.

**Administrator:** register, then run `uv run atlas set-role <email> administrator`.
**PostgreSQL:** set `ATLAS_DATABASE_URL`, then run `uv run atlas migrate && uv run atlas seed`.
**Docker:** `docker compose up --build`.
**AI answers:** optional. Without a key, the assistant quotes Atlas pages and runs tested arithmetic.

## Read more

[Architecture](ARCHITECTURE.md) · [Method](METHODOLOGY.md) · [Disclosure policy](DISCLOSURE_POLICY.md) · [Data dictionary](DATA_DICTIONARY.md) · [Build status and test results](IMPLEMENTATION_PLAN.md) · [Comparison with the Chemical Atlas](REFERENCE_PARITY.md) · [Migrations and rollback](docs/MIGRATIONS.md) · [Partner files](integrations/README.md) · [Design system](docs/DESIGN_SYSTEM.md)
