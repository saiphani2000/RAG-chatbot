"""Analytics API — comprehensive metrics for owners and customers."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlmodel import Session, select

from app.database import get_session
from app.models import Conversation, Message, Escalation, Source, Chunk, Document
from app.plan_limits import is_pro_or_business

router = APIRouter(prefix="/analytics", tags=["analytics"])

get_session_dep = get_session


def _naive_utc(dt: datetime) -> datetime:
    """Ensure datetime is comparable; DB stores naive UTC."""
    if dt.tzinfo:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _date_key(dt: datetime) -> str:
    return _naive_utc(dt).strftime("%Y-%m-%d")


def _hour_key(dt: datetime) -> int:
    return _naive_utc(dt).hour


@router.get("/overview")
def get_analytics_overview(
    org_id: str,
    days: int = Query(default=30, ge=1, le=365),
    session: Session = Depends(get_session_dep),
) -> dict[str, Any]:
    """
    Comprehensive analytics for an organization.
    Pro and Business plans only. Starter can use /analytics/summary.
    """
    if not is_pro_or_business(session, org_id):
        raise HTTPException(
            status_code=403,
            detail="Full analytics (deflection, time series, top sources) are available on Pro and Business plans. Upgrade in Billing.",
        )
    now = datetime.utcnow()
    start = now - timedelta(days=days)

    convs = list(
        session.exec(select(Conversation).where(Conversation.org_id == org_id))
    )
    convs_in_range = [c for c in convs if _naive_utc(c.created_at) >= start]

    msg_select = (
        select(Message)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(Conversation.org_id == org_id)
    )
    msgs = list(session.exec(msg_select))

    escs = list(session.exec(select(Escalation).where(Escalation.org_id == org_id)))
    escs_in_range = [e for e in escs if _naive_utc(e.created_at) >= start]

    conv_ids = {c.id for c in convs_in_range}
    msgs_in_range = [m for m in msgs if m.conversation_id in conv_ids]
    escs_in_range_ids = {e.conversation_id for e in escs_in_range}

    # --- KPI metrics ---
    unique_visitors = len({c.visitor_id for c in convs_in_range if c.visitor_id})
    total_messages = len(msgs_in_range)
    user_messages = len([m for m in msgs_in_range if m.role == "user"])
    assistant_messages = len([m for m in msgs_in_range if m.role == "assistant"])

    convs_with_esc = sum(1 for c in convs_in_range if c.id in escs_in_range_ids)
    escalation_rate = (
        (convs_with_esc / len(convs_in_range) * 100) if convs_in_range else 0
    )
    deflection_rate_pct = 100 - escalation_rate if convs_in_range else 0

    # Leads captured: escalations with email or phone
    leads_captured = sum(
        1 for e in escs_in_range
        if (e.user_contact or {}) and ((e.user_contact.get("email") or e.user_contact.get("phone")))
    )

    # Cost estimate: deflected conversations * avg support mins per chat → hours saved (assume 5 min/chat)
    avg_mins_per_support_chat = 5
    deflected_count = len(convs_in_range) - convs_with_esc
    cost_estimate_hours_saved = round(deflected_count * avg_mins_per_support_chat / 60, 1) if convs_in_range else 0

    messages_per_conv = (
        total_messages / len(convs_in_range) if convs_in_range else 0
    )

    # First response time: time from first user msg to first assistant msg per conv
    response_times: list[float] = []
    for cid in conv_ids:
        c_msgs = sorted(
            [m for m in msgs_in_range if m.conversation_id == cid],
            key=lambda m: _naive_utc(m.created_at),
        )
        first_user = next((m for m in c_msgs if m.role == "user"), None)
        first_asst = next((m for m in c_msgs if m.role == "assistant"), None)
        if first_user and first_asst:
            t1 = _naive_utc(first_user.created_at)
            t2 = _naive_utc(first_asst.created_at)
            if t2 > t1:
                response_times.append((t2 - t1).total_seconds())
    avg_response_time_sec = sum(response_times) / len(response_times) if response_times else 0

    # Escalation resolution: claimed, closed
    escs_open = [e for e in escs_in_range if e.status == "open"]
    escs_closed = [e for e in escs_in_range if e.status == "closed"]
    escs_claimed = [e for e in escs_in_range if getattr(e, "claimed_by", None)]
    avg_time_to_close: float | None = None
    if escs_closed:
        closes = []
        for e in escs_closed:
            created = _naive_utc(e.created_at)
            updated = _naive_utc(e.updated_at)
            closes.append((updated - created).total_seconds())
        avg_time_to_close = sum(closes) / len(closes)

    # --- Time series (daily) ---
    convs_by_day: dict[str, int] = defaultdict(int)
    msgs_by_day: dict[str, int] = defaultdict(int)
    escs_by_day: dict[str, int] = defaultdict(int)
    visitors_by_day: dict[str, set[str]] = defaultdict(set)

    for c in convs_in_range:
        d = _date_key(c.created_at)
        convs_by_day[d] += 1
        if c.visitor_id:
            visitors_by_day[d].add(c.visitor_id)

    for m in msgs_in_range:
        msgs_by_day[_date_key(m.created_at)] += 1

    for e in escs_in_range:
        escs_by_day[_date_key(e.created_at)] += 1

    # Fill gaps
    all_dates = set(convs_by_day) | set(msgs_by_day) | set(escs_by_day)
    d = start
    while d <= now:
        all_dates.add(_date_key(d))
        d += timedelta(days=1)

    sorted_dates = sorted(all_dates)
    time_series = [
        {
            "date": d,
            "conversations": convs_by_day.get(d, 0),
            "messages": msgs_by_day.get(d, 0),
            "escalations": escs_by_day.get(d, 0),
            "unique_visitors": len(visitors_by_day.get(d, set())),
        }
        for d in sorted_dates
    ]

    # --- Hourly distribution (when do conversations start) ---
    hourly: dict[int, int] = defaultdict(int)
    for c in convs_in_range:
        hourly[_hour_key(c.created_at)] += 1
    hourly_dist = [
        {"hour": h, "count": hourly.get(h, 0)}
        for h in range(24)
    ]

    # --- Escalation reasons distribution ---
    reason_counts: dict[str, int] = defaultdict(int)
    for e in escs_in_range:
        r = e.reason or "Unknown"
        if len(r) > 80:
            r = r[:77] + "..."
        reason_counts[r] += 1
    escalation_reasons = [
        {"reason": k, "count": v}
        for k, v in sorted(reason_counts.items(), key=lambda x: -x[1])
    ][:15]

    # Top unanswered: last user message before escalation (proxy for "what customers ask that KB doesn't answer")
    top_unanswered: list[dict[str, Any]] = []
    for e in escs_in_range:
        cid = e.conversation_id
        c_msgs = sorted(
            [m for m in msgs_in_range if m.conversation_id == cid and m.role == "user"],
            key=lambda m: _naive_utc(m.created_at),
        )
        if c_msgs:
            last_q = (c_msgs[-1].content or "").strip()[:120]
            if last_q:
                top_unanswered.append({"question": last_q, "reason": e.reason or ""})
    seen: set[str] = set()
    top_unanswered_dedup = []
    for u in top_unanswered:
        key = u["question"][:60]
        if key not in seen:
            seen.add(key)
            top_unanswered_dedup.append(u)
    top_unanswered_questions = top_unanswered_dedup[:10]

    # --- Escalation priority distribution ---
    priority_counts: dict[str, int] = defaultdict(int)
    for e in escs_in_range:
        p = getattr(e, "priority", "normal") or "normal"
        priority_counts[p] += 1
    escalation_priority = [{"priority": k, "count": v} for k, v in priority_counts.items()]

    # --- Source/citation usage (from assistant messages) ---
    source_citations: dict[str, int] = defaultdict(int)
    for m in msgs_in_range:
        if m.role == "assistant" and m.citations:
            for c in m.citations:
                if isinstance(c, dict) and c.get("source_title"):
                    source_citations[c["source_title"]] += 1
    top_sources = [
        {"source_title": k, "citations": v}
        for k, v in sorted(source_citations.items(), key=lambda x: -x[1])
    ][:15]

    # --- Messages per conversation distribution (buckets) ---
    conv_msg_counts: dict[str, int] = defaultdict(int)
    for m in msgs_in_range:
        conv_msg_counts[m.conversation_id] += 1
    buckets = {"1-2": 0, "3-5": 0, "6-10": 0, "11-20": 0, "21+": 0}
    for cnt in conv_msg_counts.values():
        if cnt <= 2:
            buckets["1-2"] += 1
        elif cnt <= 5:
            buckets["3-5"] += 1
        elif cnt <= 10:
            buckets["6-10"] += 1
        elif cnt <= 20:
            buckets["11-20"] += 1
        else:
            buckets["21+"] += 1
    bucket_order = ["1-2", "3-5", "6-10", "11-20", "21+"]
    messages_per_conv_dist = [{"bucket": k, "count": buckets[k]} for k in bucket_order]

    # --- New vs returning visitors (approximation: first conv in range = new) ---
    visitor_first_conv: dict[str, str] = {}
    for c in convs_in_range:
        if c.visitor_id and c.visitor_id not in visitor_first_conv:
            visitor_first_conv[c.visitor_id] = c.id
    visitors_in_range = list(visitor_first_conv.keys())
    convs_by_visitor: dict[str, list[str]] = defaultdict(list)
    for c in convs:
        if c.visitor_id:
            convs_by_visitor[c.visitor_id].append(c.id)
    new_visitors = sum(
        1 for vid in visitors_in_range
        if len(convs_by_visitor.get(vid, [])) <= 1
    )
    returning_visitors = unique_visitors - new_visitors

    # --- Knowledge base stats ---
    sources = list(session.exec(select(Source).where(Source.org_id == org_id)))
    docs = list(
        session.exec(
            select(Document).join(Source, Document.source_id == Source.id).where(Source.org_id == org_id)
        )
    )
    chunks = list(
        session.exec(
            select(Chunk).where(Chunk.org_id == org_id)
        )
    )

    return {
        "period_days": days,
        "period_start": start.isoformat(),
        "period_end": now.isoformat(),
        "kpis": {
            "total_conversations": len(convs_in_range),
            "total_messages": total_messages,
            "user_messages": user_messages,
            "assistant_messages": assistant_messages,
            "unique_visitors": unique_visitors,
            "new_visitors": new_visitors,
            "returning_visitors": returning_visitors,
            "escalation_count": len(escs_in_range),
            "escalation_rate_pct": round(escalation_rate, 2),
            "deflection_rate_pct": round(deflection_rate_pct, 2),
            "leads_captured": leads_captured,
            "cost_estimate_hours_saved": cost_estimate_hours_saved,
            "escalations_open": len(escs_open),
            "escalations_closed": len(escs_closed),
            "escalations_claimed": len(escs_claimed),
            "avg_messages_per_conversation": round(messages_per_conv, 2),
            "avg_first_response_time_sec": round(avg_response_time_sec, 2),
            "avg_time_to_close_escalation_sec": round(avg_time_to_close, 2) if avg_time_to_close is not None else None,
            "sources_count": len(sources),
            "documents_count": len(docs),
            "chunks_count": len(chunks),
        },
        "time_series": time_series,
        "hourly_distribution": hourly_dist,
        "escalation_reasons": escalation_reasons,
        "top_unanswered_questions": top_unanswered_questions,
        "escalation_priority": escalation_priority,
        "top_cited_sources": top_sources,
        "messages_per_conversation_dist": messages_per_conv_dist,
    }


@router.get("/summary")
def get_analytics_summary(
    org_id: str,
    days: int = Query(default=7, ge=1, le=90),
    session: Session = Depends(get_session_dep),
) -> dict[str, Any]:
    """
    Lightweight summary for embedding (customer-facing widget).
    """
    now = datetime.utcnow()
    start = now - timedelta(days=days)

    convs = list(
        session.exec(select(Conversation).where(Conversation.org_id == org_id))
    )
    convs_in_range = [c for c in convs if _naive_utc(c.created_at) >= start]

    msg_select = (
        select(Message)
        .join(Conversation, Message.conversation_id == Conversation.id)
        .where(Conversation.org_id == org_id)
    )
    msgs = list(session.exec(msg_select))
    conv_ids = {c.id for c in convs_in_range}
    msgs_in_range = [m for m in msgs if m.conversation_id in conv_ids]

    escs = list(session.exec(select(Escalation).where(Escalation.org_id == org_id)))
    escs_in_range = [e for e in escs if _naive_utc(e.created_at) >= start]
    escs_in_range_ids = {e.conversation_id for e in escs_in_range}

    unique_visitors = len({c.visitor_id for c in convs_in_range if c.visitor_id})
    convs_with_esc = sum(1 for c in convs_in_range if c.id in escs_in_range_ids)
    escalation_rate = (
        (convs_with_esc / len(convs_in_range) * 100) if convs_in_range else 0
    )

    return {
        "period_days": days,
        "conversations": len(convs_in_range),
        "messages": len(msgs_in_range),
        "unique_visitors": unique_visitors,
        "escalations": len(escs_in_range),
        "escalation_rate_pct": round(escalation_rate, 1),
        "avg_messages_per_conversation": (
            round(len(msgs_in_range) / len(convs_in_range), 1) if convs_in_range else 0
        ),
    }
