from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, Boolean
from datetime import datetime, timezone

from backend.database.db import Base


class Session(Base):
    """A chat session (one continuous conversation thread) for a user."""
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_uid = Column(String(64), unique=True, index=True)  # public UUID
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    language = Column(String(10), default="en")
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    handed_off_to_human = Column(Boolean, default=False)
    summary = Column(Text, nullable=True)
    # --- Conversation history additions (bonus: rename/pin/delete chats) ---
    title = Column(String(120), nullable=True)       # auto-set from first message, or renamed by user
    pinned = Column(Boolean, default=False)
    is_deleted = Column(Boolean, default=False)       # soft delete — keeps data, hides from history list


class Message(Base):
    """A single message (user or assistant) inside a session — conversation memory."""
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False)
    role = Column(String(20))  # "user" | "assistant" | "system"
    content = Column(Text)
    agent = Column(String(Text), nullable=True)  # which agent produced this (if assistant)
    intent = Column(String(40), nullable=True)
    sentiment_score = Column(Float, nullable=True)
    language = Column(String(10), default="en")
    timestamp = Column(DateTime, default=lambda: datetime.now())
