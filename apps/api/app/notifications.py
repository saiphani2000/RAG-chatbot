"""Escalation notifications via SMTP and/or Slack."""

import logging
import smtplib
import threading
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

import httpx
from config import get_settings
from sqlmodel import Session, select

from app.database import engine
from app.models import Integration

logger = logging.getLogger(__name__)
settings = get_settings()


def _send_escalation_in_background(
    org_id: str,
    conversation_summary: str,
    reason: str,
    user_contact: dict,
    conversation_id: str | None,
    escalation_id: str | None = None,
    priority: str = "normal",
):
    """Run send_escalation_notification in a background thread (uses fresh session)."""

    def _run():
        try:
            with Session(engine) as session:
                send_escalation_notification(
                    org_id,
                    conversation_summary,
                    reason,
                    user_contact,
                    session,
                    conversation_id=conversation_id,
                    escalation_id=escalation_id,
                    priority=priority,
                )
        except Exception as e:
            logger.exception("Background escalation notification failed: %s", e)

    threading.Thread(target=_run, daemon=True).start()


def _format_user_contact(uc: dict | None) -> str:
    """Format user_contact for display."""
    if not uc:
        return ""
    parts = []
    if uc.get("email"):
        parts.append(f"Email: {uc['email']}")
    if uc.get("phone"):
        parts.append(f"Phone: {uc['phone']}")
    if uc.get("visitor_id"):
        parts.append(f"Visitor: {uc['visitor_id']}")
    return "\n".join(parts) if parts else ""


def _get_org_integrations(session: Session, org_id: str) -> dict:
    """Get integrations for org (slack webhook, smtp overrides, owner email, webhooks)."""
    integrations = session.exec(
        select(Integration).where(Integration.org_id == org_id)
    ).all()
    result = {"slack": None, "smtp": {}, "owner_email": None, "webhooks": []}
    for i in integrations:
        if i.type == "slack":
            result["slack"] = (i.config or {}).get("webhook_url") or settings.slack_webhook_url
        elif i.type == "smtp":
            result["smtp"] = i.config or {}
            result["owner_email"] = result["owner_email"] or (i.config or {}).get("to_email")
        elif i.type == "owner_notification":
            result["owner_email"] = result["owner_email"] or (i.config or {}).get("email")
        elif i.type == "webhook":
            url = (i.config or {}).get("url")
            if url:
                result["webhooks"].append(url)
    if not result["slack"]:
        result["slack"] = settings.slack_webhook_url
    return result


def send_escalation_notification(
    org_id: str,
    conversation_summary: str,
    reason: str,
    user_contact: dict,
    session: Session,
    conversation_id: str | None = None,
    escalation_id: str | None = None,
    priority: str = "normal",
):
    """Send escalation notification via Slack and/or email."""
    integrations = _get_org_integrations(session, org_id)
    cfg = get_settings()
    dashboard_url = cfg.web_app_url.rstrip("/") if cfg.web_app_url else ""
    conv_link = f"{dashboard_url}/dashboard/conversations/{conversation_id}" if dashboard_url and conversation_id else ""

    # Slack Block Kit for rich formatting
    blocks = [
        {
            "type": "header",
            "text": {"type": "plain_text", "text": "🆕 Support Escalation", "emoji": True},
        },
        {
            "type": "section",
            "fields": [
                {"type": "mrkdwn", "text": f"*Reason:*\n{reason}"},
                {"type": "mrkdwn", "text": f"*Contact:*\n{_format_user_contact(user_contact) or 'Not provided'}"},
            ],
        },
        {"type": "section", "text": {"type": "mrkdwn", "text": f"*Conversation preview:*\n```{conversation_summary[:800]}```"}},
    ]
    if conv_link:
        blocks.append({
            "type": "actions",
            "elements": [{
                "type": "button",
                "text": {"type": "plain_text", "text": "View conversation", "emoji": True},
                "url": conv_link,
            }],
        })

    if integrations["slack"]:
        try:
            with httpx.Client() as client:
                payload = {"blocks": blocks} if blocks else {"text": f"Support Escalation\nReason: {reason}\n{conversation_summary}"}
                client.post(integrations["slack"], json=payload, timeout=10)
            logger.info("Slack escalation notification sent for org_id=%s", org_id)
        except Exception as e:
            logger.warning("Slack notification failed for org_id=%s: %s", org_id, e)

    webhook_payload = {
        "event": "escalation.created",
        "org_id": org_id,
        "conversation_id": conversation_id,
        "escalation_id": escalation_id,
        "reason": reason,
        "priority": priority,
        "conversation_summary": conversation_summary[:1500],
        "user_contact": user_contact,
    }
    for url in integrations.get("webhooks", []):
        try:
            with httpx.Client() as client:
                client.post(url, json=webhook_payload, timeout=10)
            logger.info("Webhook escalation notification sent to %s for org_id=%s", url[:50], org_id)
        except Exception as e:
            logger.warning("Webhook notification failed for org_id=%s (url=%s): %s", org_id, url[:50], e)

    smtp_cfg = integrations["smtp"] or {}
    host = smtp_cfg.get("host") or settings.smtp_host
    to_email = smtp_cfg.get("to_email") or integrations.get("owner_email") or settings.escalation_owner_email or ""
    if not host or not settings.smtp_from_email:
        logger.info("Email skipped: SMTP host or from_email not configured")
    elif not to_email:
        logger.info("Email skipped: no to_email (set owner email in Settings or ESCALATION_OWNER_EMAIL env)")
    else:
        try:
            port = smtp_cfg.get("port", settings.smtp_port)
            user = smtp_cfg.get("user") or settings.smtp_user
            password = smtp_cfg.get("password") or settings.smtp_password
            contact_str = _format_user_contact(user_contact) or "Not provided"
            html_body = f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Support Escalation</title></head>
<body style="font-family:system-ui,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px">
  <h1 style="color:#7c3aed">Support Escalation</h1>
  <p><strong>Reason:</strong><br>{reason.replace(chr(10), "<br>")}</p>
  <p><strong>Conversation summary:</strong></p>
  <p style="background:#f4f4f5;padding:12px;border-radius:8px">{conversation_summary[:1500].replace(chr(10), "<br>")}</p>
  <p><strong>Contact:</strong> {contact_str.replace(chr(10), "<br>")}</p>
  <p style="color:#71717a;font-size:14px">— SupportCopilot</p>
</body>
</html>"""
            plain_body = f"Support Escalation\n\nReason: {reason}\n\nSummary: {conversation_summary}\n\nContact: {contact_str}"
            msg_mime = MIMEMultipart("alternative")
            msg_mime["Subject"] = "Support Escalation - SupportCopilot"
            msg_mime["From"] = settings.smtp_from_email
            msg_mime["To"] = to_email
            msg_mime.attach(MIMEText(plain_body, "plain"))
            msg_mime.attach(MIMEText(html_body, "html"))
            with smtplib.SMTP(host, port, timeout=10) as server:
                server.starttls()
                if user and password:
                    server.login(user, password)
                server.sendmail(settings.smtp_from_email, [to_email], msg_mime.as_string())
            logger.info("Email escalation notification sent to %s for org_id=%s", to_email, org_id)
        except Exception as e:
            logger.warning("Email notification failed for org_id=%s (to=%s): %s", org_id, to_email, e)
