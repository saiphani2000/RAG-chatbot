"""Escalation notifications via SMTP and/or Slack."""

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import httpx
from config import get_settings
from sqlmodel import Session, select
from app.models import Integration

settings = get_settings()


def _get_org_integrations(session: Session, org_id: str) -> dict:
    """Get integrations for org (slack webhook, smtp overrides)."""
    integrations = session.exec(
        select(Integration).where(Integration.org_id == org_id)
    ).all()
    result = {"slack": None, "smtp": {}}
    for i in integrations:
        if i.type == "slack":
            result["slack"] = i.config.get("webhook_url") or settings.slack_webhook_url
        elif i.type == "smtp":
            result["smtp"] = i.config
    if not result["slack"]:
        result["slack"] = settings.slack_webhook_url
    return result


def send_escalation_notification(
    org_id: str,
    conversation_summary: str,
    reason: str,
    user_contact: dict,
    session: Session,
):
    """Send escalation notification via Slack and/or email."""
    integrations = _get_org_integrations(session, org_id)

    msg = f"""*Support Escalation*

*Reason:* {reason}
*Conversation summary:* {conversation_summary}
*User contact:* {user_contact or 'Not provided'}
"""

    if integrations["slack"]:
        try:
            with httpx.Client() as client:
                client.post(
                    integrations["slack"],
                    json={"text": msg},
                    timeout=10,
                )
        except Exception:
            pass

    smtp_cfg = integrations["smtp"] or {}
    host = smtp_cfg.get("host") or settings.smtp_host
    to_email = smtp_cfg.get("to_email", "")
    if host and settings.smtp_from_email and to_email:
        try:
            port = smtp_cfg.get("port", settings.smtp_port)
            user = smtp_cfg.get("user") or settings.smtp_user
            password = smtp_cfg.get("password") or settings.smtp_password
            body = f"Support Escalation\n\nReason: {reason}\n\nSummary: {conversation_summary}\n\nUser: {user_contact}"
            msg_mime = MIMEMultipart()
            msg_mime["Subject"] = "Support Escalation - SupportCopilot"
            msg_mime["From"] = settings.smtp_from_email
            msg_mime["To"] = to_email
            msg_mime.attach(MIMEText(body, "plain"))
            with smtplib.SMTP(host, port) as server:
                server.starttls()
                if user and password:
                    server.login(user, password)
                server.sendmail(settings.smtp_from_email, [to_email], msg_mime.as_string())
        except Exception:
            pass
