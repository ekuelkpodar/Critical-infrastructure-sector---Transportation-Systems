# Migrations and rollback

| Revision | Adds |
|---|---|
| `0001_baseline` | Core tables, constraints and four public statistics views |
| `0002_transportation` | Modes, encyclopedia, glossary, concepts, comparison fields on measures, release editions, publication type and retraction flags for papers, self-check answer states, record revisions |

Both only add tables and columns.

## Upgrade

```bash
# 1. Back up. SQLite (safe while the app is running):
python3 -c "import sqlite3; sqlite3.connect('data/transportation.db').backup(sqlite3.connect('data/backup.db'))"
#    PostgreSQL:
pg_dump "$ATLAS_DATABASE_URL" > backup.sql

# 2. Try the upgrade on the copy first.
ATLAS_DATABASE_URL="sqlite:///$PWD/data/backup-test.db" uv run atlas migrate     # after copying backup.db to backup-test.db

# 3. Upgrade and reload the content. Both are safe to run again.
uv run atlas migrate && uv run atlas seed
```

Seeding again does not duplicate rows, and does not undo corrections or withdrawals made on the administration page.

## Go back

```bash
uv run alembic downgrade 0001_baseline
```

**This deletes data.** It permanently removes corrections, withdrawals and self-check answer states. Restoring the backup is safer.

To undo a data refresh, no migration is needed: `uv run atlas rollback <dataset>`.

`tests/api/test_migrations.py` upgrades, goes back and upgrades again on a file that already holds a row.

This app has its own database. Never point it at the Chemical Atlas database.
