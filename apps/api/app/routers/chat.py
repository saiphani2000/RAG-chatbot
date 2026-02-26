"""Chat API with RAG and citations."""

import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

from app.database import get_session
from app.models import Conversation, Message, Escalation
from app.retrieval import retrieve_chunks
from app.chat import chat as chat_logic
from app.rate_limit import check_rate_limit
from app.notifications import _send_escalation_in_background
from config import get_settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["chat"])
settings = get_settings()


class ChatRequest(BaseModel):
    org_id: str
    conversation_id: Optional[str] = None
    user_message: str
    visitor_id: Optional[str] = None
    escalate: Optional[bool] = None  # User clicked "Talk to human"
    visitor_email: Optional[str] = None  # Optional contact for follow-up
    visitor_phone: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    citations: list[dict]
    should_escalate: bool
    escalation_reason: Optional[str]
    conversation_id: str
    message_id: str


get_session_dep = get_session


@router.post("", response_model=ChatResponse)
def post_chat(req: ChatRequest, session: Session = Depends(get_session_dep)):
    if not check_rate_limit(req.org_id, settings.rate_limit_per_minute):
        raise HTTPException(status_code=429, detail="Rate limit exceeded")

    if not req.user_message.strip():
        raise HTTPException(status_code=400, detail="user_message is required")

    conv_id = req.conversation_id
    if not conv_id:
        conv = Conversation(org_id=req.org_id, visitor_id=req.visitor_id)
        session.add(conv)
        session.commit()
        session.refresh(conv)
        conv_id = conv.id
    else:
        conv = session.get(Conversation, conv_id)
        if not conv or conv.org_id != req.org_id:
            raise HTTPException(status_code=404, detail="Conversation not found")

    # Save user message
    user_msg = Message(
        conversation_id=conv_id,
        role="user",
        content=req.user_message,
    )
    session.add(user_msg)
    session.commit()
    session.refresh(user_msg)

    # Manual escalate
    if req.escalate:
        user_contact = {"visitor_id": req.visitor_id}
        if req.visitor_email:
            user_contact["email"] = req.visitor_email.strip()
        if req.visitor_phone:
            user_contact["phone"] = req.visitor_phone.strip()
        esc = Escalation(
            org_id=req.org_id,
            conversation_id=conv_id,
            reason="User requested human support",
            status="open",
            user_contact=user_contact,
        )
        session.add(esc)
        session.commit()
        # Build summary from messages
        msgs = list(session.exec(select(Message).where(Message.conversation_id == conv_id).order_by(Message.created_at)))
        summary = "\n".join(f"{m.role}: {m.content[:200]}" for m in msgs[-10:])
        _send_escalation_in_background(
            req.org_id, summary, esc.reason, esc.user_contact or {}, conv_id,
            escalation_id=esc.id, priority=getattr(esc, "priority", "normal") or "normal",
        )
        answer = "We've notified our team and they'll reach out soon."
        if user_contact.get("email") or user_contact.get("phone"):
            answer += " If you shared contact details, they'll use those."
        answer += " You can also send another message here — our team may reply in this chat."
        return ChatResponse(
            answer=answer,
            citations=[],
            should_escalate=True,
            escalation_reason="User requested human support",
            conversation_id=conv_id,
            message_id=user_msg.id,
        )

    # If conversation has an open escalation, don't use RAG — let human handle it
    open_esc = session.exec(
        select(Escalation).where(
            Escalation.conversation_id == conv_id,
            Escalation.org_id == req.org_id,
            Escalation.status == "open",
        )
    ).first()
    if open_esc:
        return ChatResponse(
            answer="Your message has been sent. Our team will reply here shortly.",
            citations=[],
            should_escalate=False,
            escalation_reason=None,
            conversation_id=conv_id,
            message_id=user_msg.id,
        )

    # Fetch recent conversation history to give the LLM multi-turn context
    prior_messages = list(
        session.exec(
            select(Message)
            .where(Message.conversation_id == conv_id)
            .order_by(Message.created_at)
        )
    )
    # Exclude the user message we just saved (last item) so we don't duplicate it
    prior_messages = prior_messages[:-1]
    conversation_history = [
        {"role": m.role, "content": m.content}
        for m in prior_messages
        if m.role in ("user", "assistant") and m.content
    ]

    # Retrieve and generate
    chunks = retrieve_chunks(session, req.org_id, req.user_message, top_k=8)
    if not chunks:
        logger.info("Chat: no chunks retrieved for org_id=%s", req.org_id)
    result = chat_logic(req.org_id, req.user_message, chunks, conversation_history)

    # Save assistant message
    asst_msg = Message(
        conversation_id=conv_id,
        role="assistant",
        content=result["answer"],
        citations=result["citations"],
    )
    session.add(asst_msg)
    session.commit()
    session.refresh(asst_msg)

    if result["should_escalate"] and result["escalation_reason"]:
        esc = Escalation(
            org_id=req.org_id,
            conversation_id=conv_id,
            reason=result["escalation_reason"],
            status="open",
            conversation_summary=result["answer"][:500],
            user_contact={"visitor_id": req.visitor_id},
        )
        session.add(esc)
        session.commit()
        session.refresh(esc)
        msgs = list(session.exec(select(Message).where(Message.conversation_id == conv_id).order_by(Message.created_at)))
        summary = "\n".join(f"{m.role}: {m.content[:200]}" for m in msgs[-10:])
        _send_escalation_in_background(
            req.org_id, summary, esc.reason, esc.user_contact or {}, conv_id,
            escalation_id=esc.id, priority=getattr(esc, "priority", "normal") or "normal",
        )

    return ChatResponse(
        answer=result["answer"],
        citations=result["citations"],
        should_escalate=result["should_escalate"],
        escalation_reason=result.get("escalation_reason"),
        conversation_id=conv_id,
        message_id=asst_msg.id,
    )
