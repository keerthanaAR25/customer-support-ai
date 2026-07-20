from zoneinfo import ZoneInfo

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from datetime import datetime, timezone

from backend.database.db import Base


class Ticket(Base):
    """Escalation ticket, auto-created when an agent can't resolve an issue
    or when sentiment/confidence crosses the escalation threshold."""
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    ticket_uid = Column(String(64), unique=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    category = Column(String(255))            # billing / technical / product / complaint / faq
    subject = Column(String(200))
    description = Column(Text)
    priority = Column(String(20), default="normal")  # low / normal / high / urgent
    status = Column(String(20), default="open")       # open / in_progress / resolved / closed
    assigned_to = Column(String(120), nullable=True)   # human agent (email/name)
    created_at = Column(DateTime, default=datetime.now)
