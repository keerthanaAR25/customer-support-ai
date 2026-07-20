"""
BONUS: Email and WhatsApp integration.

- Email: uses smtplib (works with any SMTP provider - Gmail, SendGrid, SES, etc.)
- WhatsApp: uses the Twilio WhatsApp Business API.

Both are safe no-ops (they log instead of raising) when credentials are not
configured in .env, so the rest of the app keeps working in local/dev mode
without requiring paid accounts.
"""
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from backend.core.config import settings

logger = logging.getLogger("notifications")


def send_email(to_email: str, subject: str, body: str) -> bool:
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.info(f"[DEV MODE] Email not sent (SMTP not configured). To={to_email} Subject={subject}")
        return False
    try:
        msg = MIMEMultipart()
        msg["From"] = settings.SUPPORT_FROM_EMAIL
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.SUPPORT_FROM_EMAIL, to_email, msg.as_string())
        return True
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False


def send_ticket_email(to_email: str, ticket) -> bool:
    subject = f"[Support Ticket #{ticket.ticket_uid[:8]}] {ticket.subject}"
    body = (
        f"A support ticket has been created.\n\n"
        f"Category: {ticket.category}\n"
        f"Priority: {ticket.priority}\n"
        f"Description:\n{ticket.description}\n\n"
        f"Ticket ID: {ticket.ticket_uid}\n"
    )
    return send_email(to_email, subject, body)


def send_whatsapp_message(to_number: str, body: str) -> bool:
    """to_number format: 'whatsapp:+1XXXXXXXXXX'"""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
        logger.info(f"[DEV MODE] WhatsApp not sent (Twilio not configured). To={to_number}")
        return False
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        client.messages.create(from_=settings.TWILIO_WHATSAPP_FROM, body=body, to=to_number)
        return True
    except Exception as e:
        logger.error(f"Failed to send WhatsApp message: {e}")
        return False
