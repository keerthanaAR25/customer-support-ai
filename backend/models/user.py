from zoneinfo import ZoneInfo

from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime, timezone

from backend.database.db import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_admin = Column(Boolean, default=False)
    preferred_language = Column(String(10), default="en")
    created_at = Column(DateTime, default=datetime.now)
