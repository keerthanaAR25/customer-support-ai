"""
Module 2 (Chat Interface backend) + orchestrates Modules 3-9:

Backend API Server
  -> Intent Detection Agent
  -> Sentiment Analysis (bonus)
  -> Agent Router -> Specialized Agents -> RAG -> Vector DB
  -> Response Aggregator
  -> Conversation Memory (persist)
  -> Ticket creation / Human handoff (bonus, conditional)
  -> Final Response
"""
import time
import json as _json
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session as DBSession

from backend.database.db import get_db
from backend.core.deps import get_current_user_optional
from backend.models.user import User
from backend.api.schemas import ChatRequest, ChatResponse, FeedbackRequest
from backend.agents.intent_agent import detect_intent
from backend.agents.router import route, route_stream
from backend.services.sentiment_service import analyze_sentiment, should_escalate
from backend.services.translation_service import detect_language
from backend.services.ticket_service import create_ticket, hand_off_to_human, wants_human
from backend.services.memory_service import (
    get_or_create_session, save_message, get_recent_history, history_to_snippet,
    list_sessions, rename_session, set_pinned, soft_delete_session, get_full_transcript,
)
from backend.services import metrics_service
from backend.models.feedback import Feedback
from backend.core.deps import get_current_user
from backend.api.schemas import SessionRenameRequest, SessionPinRequest

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
def chat(payload: ChatRequest, db: DBSession = Depends(get_db),
          user: User | None = Depends(get_current_user_optional)):
    _start = time.perf_counter()

    # 1. Language detection (bonus: multilingual conversations)
    language = payload.language or detect_language(payload.message)

    # 2. Conversation memory - resolve/create session
    session = get_or_create_session(db, payload.session_id, user.id if user else None, language)
    history = get_recent_history(db, session.id)
    history_snippet = history_to_snippet(history)

    # 3. Sentiment analysis (bonus: routes frustrated customers)
    sentiment = analyze_sentiment(payload.message)

    # 4. Intent Detection Agent (Module 3)
    intent_result = detect_intent(payload.message)
    intents = intent_result["intents"]

    # If sentiment is very negative, make sure the Complaint Agent is included
    if sentiment["label"] == "very_negative" and "complaint" not in intents:
        intents = ["complaint"] + intents

    # 5. Agent Router -> Specialized Agents -> RAG -> Response Aggregator (Modules 4,5,6,7)
    result = route(intents, payload.message, language=language, history_snippet=history_snippet)

    # 6. Persist conversation memory (Module 8)
    save_message(db, session.id, "user", payload.message,
                 intent=intent_result["primary_intent"], sentiment_score=sentiment["compound"],
                 language=language)
    save_message(db, session.id, "assistant", result["final_answer"],
                 agent=",".join(result["agents_invoked"]), language=language)

    # 7. Automatic ticket creation + human handoff (bonus)
    ticket_id = None
    escalate = should_escalate(sentiment) or wants_human(payload.message) or intent_result["confidence"] < 0.35
    if escalate:
        ticket = create_ticket(
            db, session_id=session.id, user_id=user.id if user else None,
            category=intent_result["primary_intent"], subject=payload.message[:80],
            description=payload.message, sentiment_label=sentiment["label"],
            notify_email=user.email if user else None,
        )
        ticket_id = ticket.ticket_uid
        hand_off_to_human(db, session)

    duration_ms = (time.perf_counter() - _start) * 1000
    metrics_service.record(duration_ms)

    return ChatResponse(
        session_id=session.session_uid,
        reply=result["final_answer"],
        agents_invoked=result["agents_invoked"],
        intents=intents,
        sources=result["sources"],
        sentiment=sentiment["label"],
        handed_off_to_human=session.handed_off_to_human,
        ticket_id=ticket_id,
        language=language,
    )


@router.get("/history/{session_id}")
def history(session_id: str, db: DBSession = Depends(get_db)):
    from backend.models.conversation import Session as ChatSession
    s = db.query(ChatSession).filter(ChatSession.session_uid == session_id).first()
    if not s:
        return {"messages": []}
    return {"messages": get_recent_history(db, s.id, limit=100)}


@router.post("/feedback")
def feedback(payload: FeedbackRequest, db: DBSession = Depends(get_db)):
    from backend.models.conversation import Session as ChatSession
    s = db.query(ChatSession).filter(ChatSession.session_uid == payload.session_id).first()
    if not s:
        return {"ok": False, "error": "session not found"}
    fb = Feedback(session_id=s.id, rating=payload.rating, comment=payload.comment)
    db.add(fb)
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Conversation history (bonus): list / rename / pin / delete past chats.
# Logged-in users only — a guest session has no user_id to look it up by
# after a page reload, so there's nothing to list for guests.
# ---------------------------------------------------------------------------

@router.get("/sessions")
def sessions(search: str | None = None, db: DBSession = Depends(get_db),
             user: User = Depends(get_current_user)):
    return {"sessions": list_sessions(db, user.id, search)}


@router.patch("/sessions/{session_uid}/rename")
def rename(session_uid: str, payload: SessionRenameRequest, db: DBSession = Depends(get_db),
           user: User = Depends(get_current_user)):
    ok = rename_session(db, session_uid, user.id, payload.title)
    if not ok:
        return {"ok": False, "error": "session not found"}
    return {"ok": True}


@router.patch("/sessions/{session_uid}/pin")
def pin(session_uid: str, payload: SessionPinRequest, db: DBSession = Depends(get_db),
        user: User = Depends(get_current_user)):
    ok = set_pinned(db, session_uid, user.id, payload.pinned)
    if not ok:
        return {"ok": False, "error": "session not found"}
    return {"ok": True}


@router.delete("/sessions/{session_uid}")
def delete_session(session_uid: str, db: DBSession = Depends(get_db),
                    user: User = Depends(get_current_user)):
    ok = soft_delete_session(db, session_uid, user.id)
    if not ok:
        return {"ok": False, "error": "session not found"}
    return {"ok": True}


@router.post("/sessions/{session_uid}/email-transcript")
def email_transcript(session_uid: str, db: DBSession = Depends(get_db),
                      user: User = Depends(get_current_user)):
    """Email integration (bonus) — was previously wired only as an invisible
    side-effect of ticket creation. This gives the customer a direct,
    visible way to email themselves a copy of the conversation."""
    from backend.models.conversation import Session as ChatSessionModel
    from backend.services.notification_service import send_email

    session = db.query(ChatSessionModel).filter(
        ChatSessionModel.session_uid == session_uid, ChatSessionModel.user_id == user.id
    ).first()
    if not session:
        return {"ok": False, "error": "session not found"}

    transcript = get_full_transcript(db, session.id)
    if not transcript:
        return {"ok": False, "error": "conversation is empty"}

    body = "\n\n".join(f"{m['role'].upper()}: {m['content']}" for m in transcript)
    subject = f"Your Nova Support conversation — {session.title or session_uid[:8]}"
    sent = send_email(user.email, subject, body)

    return {
        "ok": True,
        "sent": sent,  # False in dev mode when SMTP isn't configured — see notification_service.py
        "message": "Email sent." if sent else "SMTP isn't configured, so this was logged instead of sent (dev mode).",
    }


# ---------------------------------------------------------------------------
# Streaming chat (bonus: token-by-token responses via Server-Sent Events).
# ADDITIVE — the original POST /api/chat above is completely untouched and
# still works exactly as before for any existing integrations.
#
# SSE event shapes sent as `data: <json>\n\n`:
#   {"type": "chunk", "text": "..."}                          — repeated
#   {"type": "error", "message": "..."}                       — on failure
#   {"type": "done", "session_id": ..., "agents_invoked": ..., "intents": ...,
#    "sources": ..., "sentiment": ..., "handed_off_to_human": ...,
#    "ticket_id": ..., "language": ...}                       — always last
# ---------------------------------------------------------------------------

@router.post("/stream")
def chat_stream(payload: ChatRequest, db: DBSession = Depends(get_db),
                 user: User | None = Depends(get_current_user_optional)):
    _start = time.perf_counter()

    language = payload.language or detect_language(payload.message)
    session = get_or_create_session(db, payload.session_id, user.id if user else None, language)
    history = get_recent_history(db, session.id)
    history_snippet = history_to_snippet(history)

    sentiment = analyze_sentiment(payload.message)
    intent_result = detect_intent(payload.message)
    intents = intent_result["intents"]
    if sentiment["label"] == "very_negative" and "complaint" not in intents:
        intents = ["complaint"] + intents

    # Intent detection, RAG retrieval, and routing all happen above, blocking
    # — the router needs their results before it knows which agent(s) to
    # invoke. Only the final generation step (below) is actually streamed.
    chunks, agents_invoked, sources = route_stream(
        intents, payload.message, language=language, history_snippet=history_snippet
    )

    save_message(db, session.id, "user", payload.message,
                 intent=intent_result["primary_intent"], sentiment_score=sentiment["compound"],
                 language=language)

    # --- Capture plain values BEFORE streaming starts ---
    # `db` and `session` above are only safe to use until this endpoint
    # function returns. Starlette runs the generator below in a separate
    # step from a sync endpoint's threadpool call, by which point FastAPI
    # has already closed the `Depends(get_db)` session — touching `db` or
    # `session.xxx` inside the generator raises SQLAlchemy's
    # DetachedInstanceError. Everything the generator needs is captured
    # here as plain values, and the generator opens its own independent
    # DB session for all post-stream persistence.
    session_pk = session.id
    session_uid = session.session_uid
    user_id = user.id if user else None
    user_email = user.email if user else None
    primary_intent = intent_result["primary_intent"]
    confidence = intent_result["confidence"]
    sentiment_label = sentiment["label"]
    sentiment_dict = {"compound": sentiment["compound"]}
    wants_human_flag = wants_human(payload.message)
    user_message_text = payload.message

    def event_generator():
        full_text_parts = []
        try:
            for chunk in chunks:
                full_text_parts.append(chunk)
                yield f"data: {_json.dumps({'type': 'chunk', 'text': chunk})}\n\n"
        except Exception as e:
            yield f"data: {_json.dumps({'type': 'error', 'message': str(e)})}\n\n"
            return

        full_text = "".join(full_text_parts) or "I'm sorry, I wasn't able to generate a response. Let me connect you with a human agent."

        # Fresh, independent DB session — does NOT reuse the request-scoped
        # `db`/`session` captured above, which may already be closed.
        from backend.database.db import SessionLocal
        from backend.models.conversation import Session as ChatSessionModel

        stream_db = SessionLocal()
        try:
            save_message(stream_db, session_pk, "assistant", full_text,
                         agent=",".join(agents_invoked), language=language)

            ticket_id = None
            handed_off = False
            escalate = should_escalate(sentiment_dict) or wants_human_flag or confidence < 0.35
            if escalate:
                ticket = create_ticket(
                    stream_db, session_id=session_pk, user_id=user_id,
                    category=primary_intent, subject=user_message_text[:80],
                    description=user_message_text, sentiment_label=sentiment_label,
                    notify_email=user_email,
                )
                ticket_id = ticket.ticket_uid
                fresh_session = stream_db.query(ChatSessionModel).filter(ChatSessionModel.id == session_pk).first()
                hand_off_to_human(stream_db, fresh_session)
                handed_off = True

            duration_ms = (time.perf_counter() - _start) * 1000
            metrics_service.record(duration_ms)

            done_payload = {
                "type": "done",
                "session_id": session_uid,
                "agents_invoked": agents_invoked,
                "intents": intents,
                "sources": sources,
                "sentiment": sentiment_label,
                "handed_off_to_human": handed_off,
                "ticket_id": ticket_id,
                "language": language,
            }
            yield f"data: {_json.dumps(done_payload)}\n\n"
        except Exception as e:
            yield f"data: {_json.dumps({'type': 'error', 'message': f'Saving response failed: {e}'})}\n\n"
        finally:
            stream_db.close()

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # tells nginx not to buffer this response
        },
    )