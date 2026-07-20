"""
BONUS: Automatic ticket creation + Human-agent handoff.

A ticket is auto-created whenever:
  - sentiment is very negative (angry customer), OR
  - intent confidence is low (agent isn't sure how to help), OR
  - the customer explicitly asks for a human, OR
  - the Complaint Agent is invoked.

Human handoff simply flags the session so the frontend can display a
"connecting you to a human agent" banner and (optionally) push the
conversation transcript to a live-chat/helpdesk system via webhook.
"""
import uuid
from sqlalchemy.orm import Session as DBSession

from backend.models.ticket import Ticket
from backend.models.conversation import Session as ChatSession
from backend.services.notification_service import send_ticket_email

PRIORITY_BY_SENTIMENT = {
    "very_negative": "urgent",
    "negative": "high",
}


def create_ticket(db: DBSession, session_id: int, user_id: int | None, category: str,
                   subject: str, description: str, sentiment_label: str = "neutral",
                   notify_email: str | None = None) -> Ticket:
    ticket = Ticket(
        ticket_uid=str(uuid.uuid4()),
        session_id=session_id,
        user_id=user_id,
        category=category,
        subject=subject[:200],
        description=description,
        priority=PRIORITY_BY_SENTIMENT.get(sentiment_label, "normal"),
        status="open",
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    if notify_email:
        send_ticket_email(notify_email, ticket)

    return ticket


def hand_off_to_human(db: DBSession, session: ChatSession) -> ChatSession:
    session.handed_off_to_human = True
    db.commit()
    db.refresh(session)
    return session


def wants_human(message: str) -> bool:
    triggers = ["talk to a human", "human agent", "real person", "speak to someone",
                "customer service rep", "representative", "talk to someone"]
    m = message.lower()
    return any(t in m for t in triggers)
