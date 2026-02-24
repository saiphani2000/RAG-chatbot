"""Database connection and session management."""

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
    """Create all tables. Used for MVP or migrations."""
    SQLModel.metadata.create_all(engine)
