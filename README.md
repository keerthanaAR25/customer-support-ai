# Nova Support — Multi-Agent AI Customer Support Platform

## Github link:https://github.com/keerthanaAR25/customer-support-ai

An enterprise-grade, multi-agent AI customer support system built on **RAG (Retrieval-Augmented
Generation)** and **LLMs**, with a specialized agent for each support domain (Billing, Technical,
Product, Complaint, FAQ), grounded in real company documents, with full conversation history,
voice, multilingual support, sentiment-based escalation, and a live-configurable admin console.

Unlike a single generic chatbot, this system:
- Understands customer **intent** (multi-label — a message can trigger more than one agent)
- **Routes** the query to the correct specialist agent(s)
- **Retrieves** relevant company knowledge via RAG + a vector database
- **Streams** the response token-by-token
- **Remembers** conversation history per session (rename, pin, search, delete)
- **Escalates** unresolved or negative-sentiment issues to a human, with an auto-created ticket

---

## 1. Feature summary

| Category | What's included |
|---|---|
| Auth | Register, login, JWT sessions |
| Chat | Streaming responses, typing/thinking animation, markdown + KaTeX math rendering, copy/like/dislike/regenerate, conversation history (rename/pin/search/delete), export to TXT/Markdown/PDF |
| Multi-Agent | Intent Detection → Agent Router → Billing/Technical/Product/Complaint/FAQ agents → Response Aggregator |
| RAG | Chunking → embeddings (`sentence-transformers`) → ChromaDB → domain-biased retrieval → cited sources |
| LLM | 4 interchangeable providers (Anthropic, Groq, Gemini, Ollama), live-switchable from Admin, live-tunable temperature/top-p/max-tokens from Settings |
| Voice | Speech-to-text input, text-to-speech output with pause/resume/stop/speed/voice selection, animated waveform |
| Multilingual | Auto language detection, manual override, translated replies |
| Sentiment | VADER-based analysis, biases routing to the Complaint agent, drives escalation |
| Tickets | Auto-created on escalation, priority levels, status tracking |
| Human handoff | Banner + per-message escalation indicator |
| Notifications | Email (transcript-on-demand + ticket notifications), WhatsApp (share-link for customers, admin-triggered Twilio notify for tickets) |
| AI Summaries | One-click AI-generated conversation summary for any ticket, from the Admin Dashboard |
| Admin Dashboard | Knowledge Base (drag-and-drop upload, preview, delete, reindex), Escalation Tickets, System Status (LLM/vector DB health), Prompt Editor (live persona tuning), Activity Log |
| Analytics | Conversations, messages, satisfaction, resolution rate, response time, escalation rate, conversation volume trend, top intents, top questions, activity heatmap, per-agent radar comparison, KB coverage |
| Settings | Live generation parameter tuning (temperature / top-p / max tokens) |

---

## 2. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite) + TailwindCSS + Framer Motion + Recharts |
| Backend | FastAPI (Python), SQLAlchemy ORM, JWT auth |
| LLM | Anthropic Claude / Groq (Llama 3.3) / Google Gemini / Ollama — switchable at runtime |
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` (local, free, offline) |
| Vector DB | ChromaDB (persistent local store) |
| Database | SQLite by default; PostgreSQL supported (see `DEPLOYMENT.md`) |
| Sentiment | VADER |
| Voice | Browser Web Speech API (STT + TTS) |
| PDF export | jsPDF (client-side) |
| Notifications | SMTP (email), Twilio (WhatsApp) |

---

## 3. Project structure

```
customer-support-ai/
├── frontend/                  React app
│   ├── src/components/        Chat UI, voice, export, admin modals, error boundary
│   ├── src/pages/              ChatPage, AdminDashboard, AnalyticsDashboard, SettingsPage, Login, Register
│   ├── src/hooks/               useChat, useAuth, useVoice, useConversationHistory, useTheme
│   ├── src/services/api.js     API client
│   └── src/styles/              tokens.css (design system), Tailwind config
│
├── backend/
│   ├── api/                    FastAPI routers: auth, chat (+ streaming), admin, analytics
│   ├── agents/                  intent_agent, router, aggregator, billing/technical/product/complaint/faq
│   ├── rag/                     ingest.py, retriever.py
│   ├── embeddings/              embedder.py
│   ├── vectorstore/             chroma_store.py
│   ├── database/                db.py
│   ├── models/                  user, conversation, ticket, feedback (SQLAlchemy)
│   ├── services/                sentiment, translation, ticket, notification, summary, memory, metrics, prompt_store
│   ├── core/                    config, security, deps, llm_client, timeutils
│   └── main.py                  FastAPI entrypoint
│
├── knowledge_base/              Company policy PDFs (FAQ, refund, shipping, warranty, manual, pricing)
├── datasets/                    sample_queries.json (intent test set), sample_conversations.csv, load_banking77.py
├── requirements.txt
├── docker-compose.yml
├── .env.example
├── README.md                    ← you are here
├── ARCHITECTURE.md              System design + data flow
├── QUICKSTART.md                Fast local setup
└── DEPLOYMENT.md                PostgreSQL + real deployment links
```

---

## 4. Setup instructions

### Prerequisites
- Python 3.11+
- Node.js 20+
- An LLM provider API key (Anthropic, Groq, or Gemini — or a local Ollama install)

### Backend

```bash
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1     # Windows: venv\Scripts\activate

pip install -r requirements.txt
cp .env.example .env
# edit .env: set LLM_PROVIDER, the matching API key, and JWT_SECRET

python -m backend.rag.ingest
python -m backend.scripts.create_admin admin@example.com "Admin User" a-real-password
uvicorn backend.main:app --reload --port 8000
```

API docs: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Try it out
- Ask *"I paid yesterday but Premium is still locked"* — watch it route to **both** Billing and Technical agents
- Try a frustrated message — watch sentiment-driven escalation create a ticket
- Click the mic to try voice input; click "Read aloud" for voice output
- Switch the language dropdown for multilingual replies
- Log in as admin → try Knowledge Base upload, Prompt Editor, System Status, and the AI Summary button on a ticket

For PostgreSQL setup and getting real deployment links, see **`DEPLOYMENT.md`**.
For system design and data flow, see **`ARCHITECTURE.md`**.

---

## 5. Known limitations (documented honestly)

- Response-time analytics are a rolling in-memory average — resets on server restart
- Live Model Selector / Settings changes are in-memory — mirror into `.env` to persist across restarts
- WhatsApp "notify" (admin → customer) requires the admin to enter a phone number per use — no phone field is stored on the user account by design (avoids a schema change for a rarely-used action)
- Activity heatmap bins by UTC hour, not local time

## Bonus Features
•	Voice-enabled customer support
•	Multilingual conversations
•	Sentiment analysis for routing frustrated customers
•	Automatic ticket creation
•	Human-agent handoff
•	Email and WhatsApp integration
•	AI-generated conversation summaries
•	Admin dashboar	d to update the knowledge base
•	Customer satisfaction feedback and analytics

