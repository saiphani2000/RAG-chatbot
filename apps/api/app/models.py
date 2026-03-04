"""SQLModel database models for SupportCopilot."""

from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Column, Text, JSON
from sqlmodel import Field, SQLModel, Relationship


def uuid7_str() -> str:
    """Generate UUID string for IDs."""
    return str(uuid4())


class Organization(SQLModel, table=True):
    """Organization tenant."""

    __tablename__ = "organizations"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    clerk_org_id: Optional[str] = Field(default=None, max_length=255, index=True)
    name: str = Field(max_length=255)
    plan: str = Field(max_length=50, default="none")  # none | starter | pro | business
    stripe_customer_id: Optional[str] = Field(default=None, max_length=255)
    trial_ends_at: Optional[datetime] = Field(default=None)  # Pro trial (no card) expiry
    trial_used: bool = Field(default=False)  # True once any trial has been started — never reset on cancel
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class OrgMember(SQLModel, table=True):
    """Organization membership with role."""

    __tablename__ = "org_members"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    user_id: str = Field(max_length=255, index=True)  # Clerk user ID
    role: str = Field(max_length=50, default="admin")  # owner, admin
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Source(SQLModel, table=True):
    """Knowledge source (website URL or manual FAQ)."""

    __tablename__ = "sources"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    type: str = Field(max_length=50)  # website, faq
    name: str = Field(max_length=255)
    config: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    status: str = Field(max_length=50, default="pending")  # pending, processing, ready, failed
    status_message: Optional[str] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Document(SQLModel, table=True):
    """Document within a source (page or FAQ item)."""

    __tablename__ = "documents"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    source_id: str = Field(foreign_key="sources.id", index=True)
    url: Optional[str] = Field(default=None)
    title: str = Field(max_length=500)
    content: Optional[str] = Field(default=None, sa_column=Column(Text))
    doc_metadata: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Chunk(SQLModel, table=True):
    """Text chunk metadata (embeddings stored in ChromaDB)."""

    __tablename__ = "chunks"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    document_id: str = Field(foreign_key="documents.id", index=True)
    content: str = Field(sa_column=Column(Text))
    chunk_index: int = Field(default=0)
    chunk_metadata: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    # Embeddings stored in ChromaDB, not in Postgres


class Conversation(SQLModel, table=True):
    """Chat conversation."""

    __tablename__ = "conversations"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    visitor_id: Optional[str] = Field(default=None, max_length=255, index=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Message(SQLModel, table=True):
    """Chat message."""

    __tablename__ = "messages"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    conversation_id: str = Field(foreign_key="conversations.id", index=True)
    role: str = Field(max_length=50)  # user, assistant
    content: str = Field(sa_column=Column(Text))
    citations: Optional[list] = Field(default=None, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Escalation(SQLModel, table=True):
    """Escalation record."""

    __tablename__ = "escalations"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    conversation_id: str = Field(foreign_key="conversations.id", index=True)
    reason: str = Field(max_length=500)
    status: str = Field(max_length=50, default="open")  # open, closed
    conversation_summary: Optional[str] = Field(default=None, sa_column=Column(Text))
    user_contact: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    claimed_by: Optional[str] = Field(default=None, max_length=255)  # user id or email who claimed
    priority: str = Field(max_length=50, default="normal")  # normal, urgent
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Integration(SQLModel, table=True):
    """Org integrations (Slack, SMTP config overrides)."""

    __tablename__ = "integrations"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    type: str = Field(max_length=50)  # slack, smtp
    config: dict = Field(default_factory=dict, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class EvalDataset(SQLModel, table=True):
    """Evaluation dataset with test questions."""

    __tablename__ = "eval_datasets"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    name: str = Field(max_length=255)
    items: list = Field(default_factory=list, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class EvalRun(SQLModel, table=True):
    """Evaluation run."""

    __tablename__ = "eval_runs"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    org_id: str = Field(foreign_key="organizations.id", index=True)
    dataset_id: str = Field(foreign_key="eval_datasets.id", index=True)
    status: str = Field(max_length=50, default="running")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class EvalResult(SQLModel, table=True):
    """Individual eval result."""

    __tablename__ = "eval_results"

    id: str = Field(default_factory=uuid7_str, primary_key=True)
    run_id: str = Field(foreign_key="eval_runs.id", index=True)
    question: str = Field(sa_column=Column(Text))
    expected_keywords: list = Field(default_factory=list, sa_column=Column(JSON))
    answer: Optional[str] = Field(default=None, sa_column=Column(Text))
    citations: Optional[list] = Field(default=None, sa_column=Column(JSON))
    groundedness_score: float = Field(default=0.0)
    keyword_score: float = Field(default=0.0)
    created_at: datetime = Field(default_factory=datetime.utcnow)
