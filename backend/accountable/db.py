"""The tables (SQLAlchemy Core) and the engine."""

from functools import lru_cache

import sqlalchemy as sa

from . import config

metadata = sa.MetaData()

organizations = sa.Table(
    "organizations",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String, nullable=False),
    sa.Column("website", sa.String, nullable=False, default=""),
    sa.Column("industry", sa.String, nullable=False, default=""),
    sa.Column("notes", sa.String, nullable=False, default=""),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)

contacts = sa.Table(
    "contacts",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("first_name", sa.String, nullable=False, default=""),
    sa.Column("last_name", sa.String, nullable=False),
    sa.Column("email", sa.String, nullable=False, default=""),
    sa.Column("phone", sa.String, nullable=False, default=""),
    sa.Column("job_title", sa.String, nullable=False, default=""),
    sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id"), nullable=True, index=True),
    sa.Column("status", sa.String, nullable=False, default="lead"),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)

deals = sa.Table(
    "deals",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String, nullable=False),
    sa.Column("organization_id", sa.Integer, sa.ForeignKey("organizations.id"), nullable=True, index=True),
    sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id"), nullable=True, index=True),
    sa.Column("stage", sa.String, nullable=False),
    sa.Column("value_cents", sa.Integer, nullable=False),
    sa.Column("probability", sa.Integer, nullable=False),
    sa.Column("close_date", sa.Date, nullable=True),
    sa.Column("position", sa.Integer, nullable=False, default=0),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
    sa.Index("ix_deals_stage_position", "stage", "position"),
)

activities = sa.Table(
    "activities",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("kind", sa.String, nullable=False),  # note, call, email, stage_change
    sa.Column("contact_id", sa.Integer, sa.ForeignKey("contacts.id"), nullable=True, index=True),
    sa.Column("deal_id", sa.Integer, sa.ForeignKey("deals.id"), nullable=True, index=True),
    sa.Column("description", sa.String, nullable=False),
    sa.Column("from_stage", sa.String, nullable=True),
    sa.Column("to_stage", sa.String, nullable=True),
    sa.Column("occurred_at", sa.DateTime, nullable=False, index=True),
    sa.Column("follow_up_date", sa.Date, nullable=True, index=True),
    sa.Column("follow_up_done", sa.Boolean, nullable=False, default=False),
    sa.Column("created_at", sa.DateTime, nullable=False),
    sa.Column("updated_at", sa.DateTime, nullable=False),
)

# One row, key "changed": "1" once anything is written after the last seed or empty.
meta = sa.Table(
    "meta",
    metadata,
    sa.Column("key", sa.String, primary_key=True),
    sa.Column("value", sa.String, nullable=False),
)


@lru_cache
def _engine_for(path: str) -> sa.Engine:
    return sa.create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})


def get_engine() -> sa.Engine:
    return _engine_for(str(config.db_path()))


def init_db() -> None:
    """Create the tables, and fill a new database with the sample data (R4)."""
    path = config.db_path()
    is_new = not path.exists() or path.stat().st_size == 0
    engine = get_engine()
    metadata.create_all(engine)
    if is_new:
        from .seed import load

        load(engine, sample=True)


def set_changed(conn: sa.Connection, changed: bool) -> None:
    value = "1" if changed else "0"
    updated = conn.execute(sa.update(meta).where(meta.c.key == "changed").values(value=value))
    if updated.rowcount == 0:
        conn.execute(sa.insert(meta).values(key="changed", value=value))


def has_changed(conn: sa.Connection) -> bool:
    return conn.execute(sa.select(meta.c.value).where(meta.c.key == "changed")).scalar() == "1"
