"""
Module 8 - Conversation Memory.

Persists every user message and AI response with timestamp + session ID,
and provides a short "recent history" snippet that agents use for
multi-turn context (so follow-up questions like "and what about the second
plan?" still work).
"""
import uuid
from sqlalchemy import func
from sqlalchemy.orm import Session as DBSession

from backend.models.conversation import Session as ChatSession, Message
from backend.core.timeutils import ensure_utc


def get_or_create_session(db: DBSession, session_uid: str | None, user_id: int | None,
                           language: str = "en") -> ChatSession:
    if session_uid:
        existing = db.query(ChatSession).filter(ChatSession.session_uid == session_uid).first()
        if existing:
            return existing

    session = ChatSession(
        session_uid=session_uid or str(uuid.uuid4()),
        user_id=user_id,
        language=language,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def save_message(db: DBSession, session_id: int, role: str, content: str,
                  agent: str | None = None, intent: str | None = None,
                  sentiment_score: float | None = None, language: str = "en") -> Message:
    msg = Message(
        session_id=session_id, role=role, content=content, agent=agent,
        intent=intent, sentiment_score=sentiment_score, language=language,
    )
    db.add(msg)

    # Auto-title (bonus: conversation history) — set once, from the first
    # user message, unless the user has already renamed the chat.
    if role == "user":
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if session and not session.title:
            session.title = content.strip()[:60] or "New conversation"

    db.commit()
    db.refresh(msg)
    return msg


def list_sessions(db: DBSession, user_id: int, search: str | None = None) -> list[dict]:
    """Conversation history list for the sidebar (bonus). Logged-in users only —
    guest sessions have no user_id to look them up by across page reloads."""
    query = db.query(ChatSession).filter(
        ChatSession.user_id == user_id, ChatSession.is_deleted == False  # noqa: E712
    )
    if search:
        like = f"%{search.lower()}%"
        query = query.filter(func.lower(ChatSession.title).like(like))
    sessions = query.order_by(ChatSession.pinned.desc(), ChatSession.started_at.desc()).all()

    results = []
    for s in sessions:
        last_msg = (
            db.query(Message)
            .filter(Message.session_id == s.id)
            .order_by(Message.timestamp.desc())
            .first()
        )
        results.append({
            "session_uid": s.session_uid,
            "title": s.title or "New conversation",
            "pinned": s.pinned,
            "started_at": ensure_utc(s.started_at),
            "last_message_preview": (last_msg.content[:80] if last_msg else ""),
            "message_count": db.query(func.count(Message.id)).filter(Message.session_id == s.id).scalar() or 0,
        })
    return results


def rename_session(db: DBSession, session_uid: str, user_id: int, new_title: str) -> bool:
    session = db.query(ChatSession).filter(
        ChatSession.session_uid == session_uid, ChatSession.user_id == user_id
    ).first()
    if not session:
        return False
    session.title = new_title.strip()[:120] or session.title
    db.commit()
    return True


def set_pinned(db: DBSession, session_uid: str, user_id: int, pinned: bool) -> bool:
    session = db.query(ChatSession).filter(
        ChatSession.session_uid == session_uid, ChatSession.user_id == user_id
    ).first()
    if not session:
        return False
    session.pinned = pinned
    db.commit()
    return True


def soft_delete_session(db: DBSession, session_uid: str, user_id: int) -> bool:
    session = db.query(ChatSession).filter(
        ChatSession.session_uid == session_uid, ChatSession.user_id == user_id
    ).first()
    if not session:
        return False
    session.is_deleted = True
    db.commit()
    return True


def get_recent_history(db: DBSession, session_id: int, limit: int = 10) -> list[dict]:
    messages = (
        db.query(Message)
        .filter(Message.session_id == session_id)
        .order_by(Message.timestamp.desc())
        .limit(limit)
        .all()
    )
    messages.reverse()
    return [{"role": m.role, "content": m.content} for m in messages]


def history_to_snippet(history: list[dict], max_turns: int = 6) -> str:
    trimmed = history[-max_turns:]
    return "\n".join(f"{h['role']}: {h['content']}" for h in trimmed)


def get_full_transcript(db: DBSession, session_id: int) -> list[dict]:
    messages = (
        db.query(Message).filter(Message.session_id == session_id).order_by(Message.timestamp).all()
    )
    return [{"role": m.role, "content": m.content} for m in messages]