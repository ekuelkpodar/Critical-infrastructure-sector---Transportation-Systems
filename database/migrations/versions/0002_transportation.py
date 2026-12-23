"""transportation content, comparability basis, editorial revisions, assessment response state

Additive only: new tables and nullable (or defaulted) columns. Downgrade removes exactly what was added.

Revision ID: 0002_transportation
Revises: 0001_baseline
Create Date: 2026-12-23
"""
import sqlalchemy as sa
from alembic import op

from sector_core.models import STATISTIC_VIEWS, _class_check, _status_check, statistic_view_sql

revision = "0002_transportation"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None

CONTENT = {
    "transport_modes": [sa.Column("position", sa.Integer(), nullable=False)],
    "transport_archetypes": [sa.Column("kind", sa.String(20), nullable=False), sa.Column("modes", sa.JSON(), nullable=False)],
    "glossary_terms": [],
    "transport_concepts": [],
}
METRIC_COLUMNS = [("panel", 20), ("measure_type", 40), ("price_basis", 60), ("geographic_basis", 120), ("time_basis", 80),
                  ("mode_definition", 160), ("denominator", 200)]


def upgrade() -> None:
    for table, extra in CONTENT.items():
        op.create_table(
            table,
            sa.Column("id", sa.Integer(), primary_key=True),
            *extra,
            sa.Column("slug", sa.String(120), nullable=False),
            sa.Column("name", sa.String(300), nullable=False),
            sa.Column("category", sa.String(160)),
            sa.Column("summary", sa.Text()),
            sa.Column("details", sa.JSON(), nullable=False),
            sa.Column("extra", sa.JSON(), nullable=False),
            sa.Column("source_refs", sa.JSON(), nullable=False),
            sa.Column("related", sa.JSON(), nullable=False),
            sa.Column("last_verified", sa.Date()),
            sa.Column("sector_id", sa.Integer(), sa.ForeignKey("sectors.id")),
            sa.Column("status", sa.String(20), nullable=False),
            sa.Column("classification", sa.String(30), nullable=False),
            sa.CheckConstraint(_status_check, name=f"ck_{table}_status"),
            sa.CheckConstraint(_class_check, name=f"ck_{table}_classification"),
        )
        for col in ("category", "sector_id", "status", "classification"):
            op.create_index(f"ix_{table}_{col}", table, [col])
        op.create_index(f"ix_{table}_slug", table, ["slug"], unique=True)
    op.create_index("ix_transport_archetypes_kind", "transport_archetypes", ["kind"])

    with op.batch_alter_table("metrics") as b:
        for name, size in METRIC_COLUMNS:
            b.add_column(sa.Column(name, sa.String(size)))
    with op.batch_alter_table("dataset_versions") as b:
        b.add_column(sa.Column("release_vintage", sa.String(160)))
    with op.batch_alter_table("research_publications") as b:
        b.add_column(sa.Column("publication_type", sa.String(40)))
        b.add_column(sa.Column("is_retracted", sa.Boolean()))
    with op.batch_alter_table("assessment_responses") as b:
        b.add_column(sa.Column("state", sa.String(20), nullable=False, server_default="scored"))

    op.create_table(
        "record_revisions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("record_key", sa.String(200), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("action", sa.String(20), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("changes", sa.JSON(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("actor_id", sa.Integer()),
        sa.Column("actor_role", sa.String(40)),
        sa.Column("at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("record_key", "revision", name="uq_record_revision"),
    )
    op.create_index("ix_record_revisions_record_key", "record_revisions", ["record_key"])


def downgrade() -> None:
    """Removes editorial revisions and assessment answer states for good. Back up the database first."""
    # SQLite rebuilds a table to drop a column, and refuses while a view still reads that table.
    for view in STATISTIC_VIEWS:
        op.execute(f"DROP VIEW IF EXISTS {view}")
    op.drop_table("record_revisions")
    with op.batch_alter_table("assessment_responses") as b:
        b.drop_column("state")
    with op.batch_alter_table("research_publications") as b:
        b.drop_column("is_retracted")
        b.drop_column("publication_type")
    with op.batch_alter_table("dataset_versions") as b:
        b.drop_column("release_vintage")
    with op.batch_alter_table("metrics") as b:
        for name, _ in reversed(METRIC_COLUMNS):
            b.drop_column(name)
    for table in reversed(CONTENT):
        op.drop_table(table)
    for view, domain in STATISTIC_VIEWS.items():
        op.execute(statistic_view_sql(view, domain))
