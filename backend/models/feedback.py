from zoneinfo import ZoneInfo

from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from datetime import datetime, timezone

from backend.database.db import Base


class Feedback(Base):
    """Customer satisfaction feedback (CSAT) collected at the end of a session."""
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"))
    rating = Column(Integer)               # 1-5 stars
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.now)
