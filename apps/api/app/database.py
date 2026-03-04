"""Database connection and session management."""

from datetime import datetime, timedelta

from sqlalchemy import text
from sqlmodel import Session, create_engine, SQLModel, select

from config import get_settings

# Import all models to register them with SQLModel.metadata
from app import models  # noqa: F401
from app.models import Conversation, Message, Escalation, Integration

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
    # Billing: add plan and stripe_customer_id to organizations
    try:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS plan VARCHAR(50) DEFAULT 'starter'"))
            conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255)"))
            conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMP"))
            conn.execute(text("ALTER TABLE organizations ADD COLUMN IF NOT EXISTS trial_used BOOLEAN DEFAULT FALSE"))
            conn.commit()
    except Exception:
        pass
    run_data_retention()


def run_data_retention():
    """Delete conversations older than org's conversation_retention_days (run on startup)."""
    try:
        with Session(engine) as session:
            integrations = list(
                session.exec(select(Integration).where(Integration.type == "org_settings"))
            )
            for i in integrations:
                config = i.config or {}
                days = int(config.get("conversation_retention_days") or 0)
                if days <= 0:
                    continue
                cutoff = datetime.utcnow() - timedelta(days=days)
                old_convs = list(
                    session.exec(
                        select(Conversation).where(
                            Conversation.org_id == i.org_id,
                            Conversation.created_at < cutoff,
                        )
                    )
                )
                conv_ids = [c.id for c in old_convs]
                if not conv_ids:
                    continue
                for msg in session.exec(select(Message).where(Message.conversation_id.in_(conv_ids))):
                    session.delete(msg)
                for esc in session.exec(select(Escalation).where(Escalation.conversation_id.in_(conv_ids))):
                    session.delete(esc)
                for c in old_convs:
                    session.delete(c)
            session.commit()
    except Exception:
        pass
