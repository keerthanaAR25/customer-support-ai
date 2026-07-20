# System Architecture

## 1. High-level flow

```
                         Customer (user authentication)
                                    |
                                    v
                          Web Chat Interface (React)
                                    |  POST /api/chat/stream (SSE) or /api/chat
                                    v
                          Backend API Server (FastAPI)
                                    |
                 +------------------+-----------------------+
                 v                                            v
       Intent Detection Agent                     Conversation Memory
      (LLM zero-shot classifier,                  (SQLite/Postgres: sessions,
       multi-label, keyword fallback)               messages, tickets, feedback)
                 |
                 v
     Sentiment Analysis (VADER) --> biases routing towards Complaint Agent
                 |                   on very negative sentiment
                 v
             Agent Router
                 |
   +-------------+---------------+---------------+----------------+
   v              v               v               v                v
Billing        Technical       Product         Complaint          FAQ
Agent           Agent           Agent            Agent            Agent
   |              |               |               |                |
   +--------------+-------+-------+---------------+----------------+
                           v
                 Retrieval System (RAG)
                           |
                           v
                    Vector Database (ChromaDB)
                           |
                           v
              Knowledge Base (policies, manuals, refund policy, pricing...)
                           |
                           v (top-k relevant chunks)
                  agents generate grounded, streamed answers
                           |
                           v
                  Response Aggregator
             (merges multi-agent answers into one
              coherent, streamed reply when >1 agent invoked)
                           |
                           v
              Automatic Ticketing / Human Handoff
           (triggered by: very negative sentiment,
            low intent confidence, or explicit request)
                           |
                           v
                     Final Response
                (+ email/WhatsApp notification if escalated)
```

## 2. Streaming request lifecycle (`POST /api/chat/stream`, Server-Sent Events)

1. **Language detection**, **session resolution**, **sentiment analysis**, and **intent detection**
   all run synchronously/blocking — the router needs their results before it knows which agent(s)
   to invoke.
2. **Agent Router** dedupes and selects the specialist agent(s) implied by the detected intents.
3. **Streaming generation**:
   - *Single agent*: streams directly from that agent's own LLM call — genuine token-by-token
     output from the active provider.
   - *Multiple agents*: each agent's draft answer is generated normally (blocking — the merge
     step needs all drafts complete), but the **merge itself** (the text the customer actually
     sees) is streamed token-by-token.
4. As tokens arrive, the backend emits SSE `chunk` events; the frontend appends them to a growing
   message bubble in real time.
5. Once the stream completes, a **fresh, independent DB session** (not the request-scoped one —
   see the note below) persists the assistant message, evaluates escalation, and emits a final SSE
   `done` event carrying: `agents_invoked`, `intents`, `sources`, `sentiment`, `ticket_id`,
   `handed_off_to_human`, `language`.

**Design note — DB session lifecycle in streaming endpoints:** FastAPI's `Depends(get_db)` session
is only guaranteed valid until the endpoint *function* returns; a `StreamingResponse`'s generator
runs afterward, in a separate execution step. Reusing the original `db`/ORM objects inside the
generator raises `SQLAlchemy.orm.exc.DetachedInstanceError`. This app avoids that by capturing
plain values (IDs, strings) before streaming starts, and opening a brand-new `SessionLocal()`
inside the generator for all post-stream persistence.

## 3. RAG pipeline detail (Module 7)

```
Documents (knowledge_base/*.pdf|.txt)
   |  backend/rag/ingest.py :: load_document()  [pdfplumber -> PyPDF2 fallback]
Raw text
   |  chunk_text()  (sliding window, default 800 chars / 120 overlap)
Chunks
   |  backend/embeddings/embedder.py :: embed_texts()  (sentence-transformers)
Embeddings
   |  backend/vectorstore/chroma_store.py :: upsert_chunks()
ChromaDB (persistent, on disk)
   |
[ at query time ]
User question
   | embed_query()
Query embedding
   | chroma_store.query()  (cosine similarity, optionally domain-filtered)
Top-k chunks
   | build_context_block()
Context block  ->  injected into the agent's system prompt  ->  LLM  ->  streamed answer
```

Each knowledge-base document is tagged with a `domain` (billing / technical / product / faq /
general) inferred from its filename, biasing retrieval per-agent while falling back to a full-KB
search if the domain-filtered search returns nothing.

## 4. Multi-provider LLM layer

`backend/core/llm_client.py` exposes `generate()` and `generate_stream()`; the active provider is
selected entirely by `LLM_PROVIDER` in `.env` (or live via the Admin Model Selector). Every agent
calls the same two functions regardless of provider — Anthropic, Groq, Gemini, and Ollama each
have their own internal implementation (including their own *streaming* SDK method), but present
an identical interface upward. Switching providers requires zero changes to agent code.

Generation parameters (`temperature`, `top_p`, `max_tokens`) are read live from `settings` on every
call — the Settings page changes take effect on the very next message, no restart required.
Intent detection, translation, and summarization use their own fixed low temperatures regardless
of the Settings page, since those need to stay deterministic.

## 5. Data model

- **users** — auth, `is_admin` flag, preferred language
- **sessions** — one row per chat session (`session_uid`, `title`, `pinned`, `is_deleted`,
  `handed_off_to_human`, `summary`)
- **messages** — every user/assistant turn, with `agent`, `intent`, `sentiment_score`, `language`
- **tickets** — auto-created escalations (`category`, `priority`, `status`, linked `session_id`)
- **feedback** — CSAT star ratings per session

All timestamps are written as UTC (`datetime.now(timezone.utc)`) and explicitly re-tagged with UTC
tzinfo at serialization time (`backend/core/timeutils.py`) — SQLite silently drops timezone info on
storage, which would otherwise cause the frontend to misinterpret UTC times as local time.

## 6. Multi-agent example (from the original spec)

> "I paid yesterday but Premium is still locked."

1. Intent Detection -> `{"intents": ["billing", "technical"], "primary_intent": "billing", ...}`
2. Agent Router invokes `BillingAgent` (RAG-biased toward `refund_policy`/`pricing`) **and**
   `TechnicalAgent` (RAG-biased toward `user_manual`).
3. Response Aggregator merges both drafts into one streamed reply that confirms the payment
   process and gives troubleshooting steps for the locked feature.

## 7. Deployment topology

See `DEPLOYMENT.md` for full steps. Summary:
- **Self-hosted**: `docker-compose.yml` builds `backend` (FastAPI + Uvicorn) and `frontend`
  (Vite build served by Nginx, which also reverse-proxies `/api` to the backend — including
  disabling buffering so SSE streaming actually streams through the proxy).
- **Split cloud**: backend on Render/Railway, frontend on Vercel/Netlify, Postgres via
  Render/Supabase. Requires setting `VITE_API_BASE_URL` at frontend build time (see
  `frontend/src/services/api.js`) since the two are on different domains.
