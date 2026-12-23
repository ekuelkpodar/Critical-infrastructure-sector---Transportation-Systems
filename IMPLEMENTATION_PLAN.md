# Build status

Last updated 2026-12-23.

## Done

| Step in the brief | Status |
|---|---|
| Inventory and scaffold, with its own SQLite database | Done |
| One full slice: public total → API → chart → source → browser test, and Follow a Load | Done |
| Seven modes, encyclopedia, passenger journey, dispatch, atlas, graph | Done |
| Defense, self-check, continuity, four labs, research, academy, assistant, administration | Done |
| Fresh install, upgrade on a copy, repeated seeding, offline restart, PostgreSQL, Docker | Done; results below |
| Documents, screenshots and static tour | Done |

## Test results on this machine

| Check | Result |
|---|---|
| `pnpm test:api`, SQLite | 129 passed |
| The same tests on PostgreSQL 17 | 129 passed |
| `pnpm test:web` | 47 passed |
| `pnpm test:e2e` (production build) | 149 passed, including 40 accessibility checks (20 pages in both themes) |
| `pnpm typecheck`, `uv run ruff check .`, `pnpm build` | Passed |
| Link crawl | 651 addresses, none broken |
| Fresh copy: install, migrate, seed, build | Passed |
| Offline: app started from that copy with networking switched off | 11 of 11 pages answered |
| Upgrade and rollback on a database copy | Passed; all 12,274 observations kept |
| Seed twice | Same row counts |
| Docker: three containers | Healthy. See [infrastructure/README.md](infrastructure/README.md) for how it was run |
| Partner files read by partner code | 3 of 4. See [integrations/README.md](integrations/README.md) |

Not tested: the GitHub Actions workflow, a model-written assistant answer (no key was used), screen readers, browsers other than Chromium, and use by many people at once.

## Problems found while testing, now fixed

- Going back to the earlier database version failed on SQLite, because views still used the table being changed.
- Unknown addresses returned status 200 instead of 404.
- Two quick filter changes could lose one of them.
- The web container tried to reach a package server when starting.
- `pnpm types:generate` failed: its tool cannot run on TypeScript 7. The `types` package now uses TypeScript 5.9.

## Evidence gaps

| Missing | Why | Next step |
|---|---|---|
| Pipeline mileage | PHMSA's site refuses automated access | Copy the national totals by hand and send them for review |
| Waterborne tonnage, container counts | Army Corps site refuses automated access; the BTS column has no stated unit | Request the national tables |
| Intercity rail passengers | No stated unit in the BTS column; operator's page refused access | Copy the published yearly total |
| FAF6 | Download page refused access | Download it by hand and load it as a separate dataset |
| Private parcel volume | No official national count could be verified | None. Do not estimate it |
| Rhode Island and Delaware transit totals | Fewer than three agencies, so the Atlas withholds them | None needed |

These sites refused automated access during the build: `www.bts.gov`, `transit.dot.gov`, PHMSA, FRA, FMCSA, MARAD, `transportation.gov`, GAO, USCG, EIA, FERC, OSHA, CDC/NIOSH, FEMA, ISO, UNCTAD, `congress.gov`, `www.bls.gov`, APTA, Amtrak, NAP, TRB, `ops.fhwa.dot.gov` and the USPS inspector general. Data came from official data services instead (`data.bts.gov`, `data.transportation.gov`, the BLS data services). Rules were checked in the Code of Federal Regulations.

## Still to do

1. **Expert review.** The author wrote and checked the teaching text. A transportation specialist, a safety specialist and a lawyer should review it before public use.
2. Connect partner tools. All four live integrations are pending.
3. Fill the evidence gaps above.
4. Test with screen-reader users and with beginners.
5. Before any public launch: production hosting, backups, monitoring and a shared rate limiter.
