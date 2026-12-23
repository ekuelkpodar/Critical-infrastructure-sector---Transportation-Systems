"""Upgrade and rollback on a copy that already holds data. Each test uses its own SQLite file."""
import os
import sqlite3
import subprocess
import sys

from sector_core.settings import REPO_ROOT


def _alembic(db, *args):
    r = subprocess.run([sys.executable, "-m", "alembic", *args], cwd=REPO_ROOT, env=os.environ | {"ATLAS_DATABASE_URL": f"sqlite:///{db}"}, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-1500:]
    return r.stdout + r.stderr


def _all(db, sql):
    con = sqlite3.connect(db)
    try:
        return con.execute(sql).fetchall()
    finally:
        con.close()


def test_upgrade_and_rollback_keep_existing_rows(tmp_path):
    db = tmp_path / "copy.db"
    _alembic(db, "upgrade", "0001_baseline")
    con = sqlite3.connect(db)
    con.execute("insert into user_profiles (email, password_hash, role, is_active, created_at) values ('kept@atlas-tests.org', 'x', 'registered_learner', 1, '2026-01-01')")
    con.commit()
    con.close()
    _alembic(db, "upgrade", "head")
    assert "No new upgrade operations" in _alembic(db, "check")                # models and migrations agree
    views = _all(db, "select name from sqlite_master where type='view' order by name")
    _alembic(db, "downgrade", "0001_baseline")
    assert _all(db, "select name from sqlite_master where type='view' order by name") == views
    assert not _all(db, "select name from sqlite_master where name in ('record_revisions','transport_modes') or name like '_alembic_tmp%'")
    _alembic(db, "upgrade", "head")
    assert _all(db, "select email from user_profiles") == [("kept@atlas-tests.org",)]
