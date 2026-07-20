# Quick Start

## Prerequisites
- Python 3.11+
- Node.js 20+
- An Anthropic API key ([console.anthropic.com](https://console.anthropic.com))

---

## 1. Clone & configure

```bash
git clone <your-repo-url> customer-support-ai
cd customer-support-ai
cp .env.example .env
```

Edit `.env` and set at minimum:
```
ANTHROPIC_API_KEY=sk-ant-your-real-key
JWT_SECRET=some-long-random-string
```

## 2. Backend setup

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt
```

### Ingest the knowledge base (builds the vector database)

```bash
python -m backend.rag.ingest
```

You should see output like:
```
Ingested 6 files, 24 chunks total:
  - {'file': 'faq.txt', 'domain': 'faq', 'chunks_indexed': 4}
  - {'file': 'refund_policy.txt', 'domain': 'billing', 'chunks_indexed': 4}
  ...
```

### Create an admin user (for the Admin & Analytics dashboards)

```bash
python -m backend.scripts.create_admin admin@example.com "Admin User" adminpass123
```

### Run the API server

```bash
uvicorn backend.main:app --reload --port 8000
```

The API is now live at `http://localhost:8000`. Interactive docs: `http://localhost:8000/docs`.

## 3. Frontend setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server proxies `/api` calls to the backend
automatically (see `frontend/vite.config.js`).

## 4. Try it out

- Go to `http://localhost:5173/chat` and chat as a guest, or log in / register first.
- Try the example from the spec: *"I paid yesterday but Premium is still locked."*
  → watch the reply's signal rail show both **Billing** and **Technical** agents.
- Try a frustrated message: *"This is unacceptable, I've asked three times already!"*
  → sentiment analysis routes it to the **Complaint** agent and auto-creates a ticket
  (visible under Admin → Escalation Tickets if you're logged in as admin).
- Click the 🎤 microphone icon to speak your message (voice input, Chrome/Edge recommended).
- Click "🔊 Read reply aloud" to hear the AI's response (text-to-speech).
- Switch the language dropdown to try multilingual conversations.
- Log in as the admin user you created, then visit **Knowledge Base & Tickets** to upload a
  new policy document, or **Analytics** to see conversation/agent/sentiment stats.

## 5. Run with Docker instead (optional)

```bash
docker compose up --build
```
- Backend: `http://localhost:8000`
- Frontend: `http://localhost:5173`

Remember to run the ingestion + admin-creation steps inside the backend container once, e.g.:
```bash
docker compose exec backend python -m backend.rag.ingest
docker compose exec backend python -m backend.scripts.create_admin admin@example.com "Admin" adminpass123
```

## 6. Running the sample dataset (optional sanity check)

`datasets/sample_queries.json` contains example queries with their expected intents — useful
for manually testing the Intent Detection Agent's accuracy, or wiring into a pytest suite.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `ANTHROPIC_API_KEY` errors | Make sure `.env` is populated and you're running commands from the project root so `python-dotenv` picks it up. |
| Empty RAG answers / "No relevant company documents were found" | Run `python -m backend.rag.ingest` again — the vector DB is empty until you ingest. |
| CORS errors in the browser | Confirm `CORS_ORIGINS` in `.env` includes `http://localhost:5173`. |
| Voice button doesn't appear | The Web Speech API is only supported in Chromium-based browsers (Chrome, Edge) today. |
| `sentence-transformers` download is slow on first run | It downloads the embedding model (~80MB) once and caches it locally. |
