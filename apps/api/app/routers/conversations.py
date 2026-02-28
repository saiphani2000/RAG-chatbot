"""Conversations API."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from app.database import get_session
from app.models import Conversation, Message
from app.plan_limits import has_active_subscription

router = APIRouter(prefix="/conversations", tags=["conversations"])


get_session_dep = get_session


class AddMessageRequest(BaseModel):
    content: str


@router.get("")
def list_conversations(org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to view conversations.")
    convs = list(session.exec(select(Conversation).where(Conversation.org_id == org_id).order_by(Conversation.updated_at.desc())))
    return [{"id": c.id, "visitor_id": c.visitor_id, "created_at": c.created_at.isoformat(), "updated_at": c.updated_at.isoformat()} for c in convs]


@router.get("/{conversation_id}")
def get_conversation(conversation_id: str, org_id: str, session: Session = Depends(get_session_dep)):
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to view conversations.")
    conv = session.get(Conversation, conversation_id)
    if not conv or conv.org_id != org_id:
        raise HTTPException(status_code=404, detail="Conversation not found")
    msgs = list(session.exec(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.created_at)))
    return {
        "id": conv.id,
        "visitor_id": conv.visitor_id,
        "messages": [
            {"id": m.id, "role": m.role, "content": m.content, "citations": m.citations, "created_at": m.created_at.isoformat()}
            for m in msgs
        ],
    }


@router.post("/{conversation_id}/messages")
def add_message(conversation_id: str, org_id: str, body: AddMessageRequest, session: Session = Depends(get_session_dep)):
    """Add a human reply to a conversation (support agent responds to visitor)."""
    if not has_active_subscription(session, org_id):
        raise HTTPException(status_code=403, detail="Subscribe to Starter or start Pro trial to add replies.")
    conv = session.get(Conversation, conversation_id)
    if not conv or conv.org_id != org_id:
        raise HTTPException(status_code=404, detail="Conversation not found")
    content = (body.content or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="content is required")
    msg = Message(conversation_id=conversation_id, role="assistant", content=content)
    session.add(msg)
    session.commit()
    session.refresh(msg)
    return {"id": msg.id, "role": msg.role, "content": msg.content, "created_at": msg.created_at.isoformat()}


