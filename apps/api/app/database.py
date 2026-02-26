"""Database connection and session management."""

from sqlalchemy import text
from sqlmodel import Session, create_engine, SQLModel
from config import get_settings

# Import all models to register them with SQLModel.metadata
from app import models  # noqa: F401

settings = get_settings()

engine = create_engine(
    settings.database_url,
    echo=False,
    pool_pre_ping=True,
)


def get_session():
    """Get database session."""
    with Session(engine) as session:
        yield session


def init_db():
    """Create all tables and run migrations for schema changes."""
    SQLModel.metadata.create_all(engine)
    # Phase 2/3: Add claimed_by and priority to escalations (idempotent)
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE escalations ADD COLUMN IF NOT EXISTS claimed_by VARCHAR(255)"))
            conn.execute(text("ALTER TABLE escalations ADD COLUMN IF NOT EXISTS priority VARCHAR(50) DEFAULT 'normal'"))
            conn.commit()
    except Exception:
        pass  # Columns may already exist; safe to ignore
