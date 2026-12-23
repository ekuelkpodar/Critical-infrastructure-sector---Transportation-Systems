# Architecture

```
browser ──> Next.js web app (:3000) ──/api──> FastAPI (:8000) ──> SQLite or PostgreSQL
                                                   │
              data/seeds/*.yaml, snapshots/*.json ─┘  loaded by `atlas seed`
```

The browser talks only to the web app, which passes `/api` calls to the API. The API is the only part that reads the database.

## Folders

| Path | Holds |
|---|---|
| `apps/web` | Pages, charts and the browser copy of the accounting functions |
| `apps/api/atlas_api` | Routes, sign-in, seeding, record corrections, evidence and partner exports, the `atlas` command |
| `packages/sector-core` | Database models, publication states, disclosure rules, settings, sector list |
| `packages/ui`, `visualizations`, `types` | Shared components, chart options and API types |
| `services/ingestion` | One adapter per official source, validation, snapshots, rollback |
| `services/analytics` | Observation queries, provenance and the "may these be compared?" check |
| `services/simulation` | Exact accounting, the four labs, self-check scoring |
| `services/knowledge-graph`, `services/research` | Graph build; search and the assistant |
| `data/seeds`, `data/synthetic` | Reviewed content and data; fictional fixtures |
| `database/migrations` | Alembic migrations |
| `integrations`, `scripts` | Partner files; offline consumer and document generators |

## Main ideas

**One fact table.** Every statistic is a row in `statistical_observations`, tied to a measure, place, period, dataset version and source. A missing value is empty, with a status that says why.

**Publication is decided on the server.** Records go draft → validated → reviewed → approved → published → archived. `public_filter()` removes everything unpublished or private *before* counting, paging, searching, graph building or answering. `scrub()` then removes forbidden field names from each response.

**Corrections are revisions.** The administration page never edits a record in place. A corrected edition or a withdrawal passes through the same states, is written to the audit log and is applied again after every seed. Search and assistant caches reset when content changes. A withdrawn record answers 410.

**Money is exact.** Costs use decimals, never floating point. The Python and TypeScript versions are both tested against `data/synthetic/accounting_fixtures.json`.

**Sector scope.** This app publishes Transportation content only. The other 15 sectors have directory pages and sourced links, not copied content. An unknown sector address returns 404. No setting switches sector per request.

**The address holds the view.** Filters live in the query string, so a view can be shared, reset and reached with the back button. `/sectors/transportation-systems/...` serves the same pages.

**The assistant works without AI.** It refuses unsafe requests, runs tested arithmetic for worked examples, or quotes published passages. Text it finds is treated as data, never as instructions. A model can be turned on with a key and a model name.

## Privacy and security

- Session cookies are HTTP-only. Changes need a CSRF token. Passwords are hashed.
- Private self-checks are filtered by owner. They never enter search, exports, shared links, logs or assistant context. A reviewer or administrator cannot open them.
- Guest answers stay in the browser. Scoring them on the server stores nothing.
- Fictional loads are read in the browser and are not uploaded.
- Requests are limited per address. The limiter is per process, so several API processes would need a shared store.
- Strict content security policy: the app loads no script, font or map tile from another site.

## Known limits

- Search is keyword based (TF-IDF), not semantic.
- The search index is rebuilt inside each API process.
- Nothing here deploys to a cloud provider. See [infrastructure/README.md](infrastructure/README.md).
