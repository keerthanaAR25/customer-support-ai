import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Cpu, Database, CheckCircle2, XCircle, RefreshCw, Save, RotateCcw,
  Activity, FileText, TicketIcon,
} from "lucide-react";
import * as api from "../services/api";
import KbFilePreviewModal from "../components/KbFilePreviewModal";
import SessionSummaryModal from "../components/SessionSummaryModal";

const TABS = [
  { key: "kb", label: "Knowledge Base & Tickets" },
  { key: "system", label: "System Status" },
  { key: "prompts", label: "Prompt Editor" },
  { key: "logs", label: "Activity Log" },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState("kb");

  return (
    <div className="content-scroll">
      <h2 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Admin Dashboard</h2>

      <div className="flex gap-1 mb-5 border-b border-slate-200 dark:border-slate-700" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 text-[13px] font-medium border-b-2 transition-colors ${
              tab === t.key
                ? "border-signal-blue text-signal-blue dark:text-signal-blue"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "kb" && <KnowledgeBaseAndTickets />}
      {tab === "system" && <SystemStatusPanel />}
      {tab === "prompts" && <PromptEditorPanel />}
      {tab === "logs" && <ActivityLogPanel />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 1: Knowledge Base & Tickets — unchanged logic from the original,
// only moved into its own component for the tabbed layout.
// ---------------------------------------------------------------------------
function KnowledgeBaseAndTickets() {
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketFilter, setTicketFilter] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [pendingFile, setPendingFile] = useState(null);   // selected/dropped, not yet uploaded
  const [previewFile, setPreviewFile] = useState(null);    // currently shown in the preview modal
  const [isDragging, setIsDragging] = useState(false);
  const [summarySessionUid, setSummarySessionUid] = useState(null); // ticket -> AI summary modal

  const refresh = useCallback(async () => {
    const [f, s, t] = await Promise.all([
      api.listKbFiles(),
      api.kbStats(),
      api.listTickets(ticketFilter || undefined),
    ]);
    setFiles(f.files);
    setStats(s);
    setTickets(t.tickets);
  }, [ticketFilter]);

  useEffect(() => { refresh(); }, [refresh]);

  const ACCEPTED = /\.(pdf|txt|md)$/i;

  const handleFileSelected = (file) => {
    if (!file) return;
    if (!ACCEPTED.test(file.name)) {
      setMessage(`"${file.name}" isn't a supported type — use .pdf, .txt, or .md.`);
      return;
    }
    setMessage("");
    setPendingFile(file);
  };

  const handleUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setMessage("");
    try {
      const res = await api.uploadKbFile(pendingFile);
      setMessage(`Indexed "${pendingFile.name}" — ${res.indexed.chunks_indexed} chunks added.`);
      setPendingFile(null);
      await refresh();
    } catch (err) {
      setMessage(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    await api.deleteKbFile(filename);
    await refresh();
  };

  const handleReindex = async () => {
    setMessage("Reindexing all documents...");
    await api.reindexAll();
    setMessage("Reindex complete.");
    await refresh();
  };

  const handleTicketStatus = async (uid, status) => {
    await api.updateTicketStatus(uid, status);
    await refresh();
  };

  const handleWhatsAppNotify = async (ticketUid) => {
    const phone = window.prompt("Customer's WhatsApp number (e.g. +14155551234):");
    if (!phone) return;
    try {
      const res = await api.notifyTicketWhatsApp(ticketUid, phone);
      setMessage(res.message);
    } catch (e) {
      setMessage(`WhatsApp notify failed: ${e.message}`);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelected(e.dataTransfer.files?.[0]);
  };

  return (
    <>
    <div className="grid-2" style={{ marginBottom: 24 }}>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Knowledge Base</h3>
          <span className="pill">{stats ? `${stats.total_chunks} chunks` : "…"}</span>
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: 13 }}>
          Upload policy documents, manuals, or FAQs (.pdf, .txt, .md). Each upload is
          automatically chunked, embedded, and indexed into the vector database.
        </p>

        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mt-2 rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
            isDragging
              ? "border-signal-blue bg-signal-blue-soft dark:bg-signal-blue-soft"
              : "border-slate-200 dark:border-slate-700"
          }`}
        >
          <p className="text-[12.5px] text-slate-400 mb-2">Drag &amp; drop a file here, or</p>
          <label className="btn btn-primary" style={{ display: "inline-block" }}>
            Browse files
            <input
              type="file"
              onChange={(e) => { handleFileSelected(e.target.files?.[0]); e.target.value = ""; }}
              style={{ display: "none" }}
              accept=".pdf,.txt,.md"
            />
          </label>
          <button className="btn" style={{ marginLeft: 8 }} onClick={handleReindex}>
            Reindex all
          </button>
        </div>

        {pendingFile && (
          <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <span className="text-[12.5px] font-mono truncate">{pendingFile.name}</span>
            <div className="flex gap-1.5 shrink-0">
              <button className="btn" style={{ fontSize: 11, padding: "3px 8px" }} onClick={() => setPreviewFile(pendingFile)}>
                Preview
              </button>
              <button className="btn btn-primary" style={{ fontSize: 11, padding: "3px 8px" }} onClick={handleUpload} disabled={uploading}>
                {uploading ? "Uploading…" : "Upload"}
              </button>
              <button className="btn btn-danger" style={{ fontSize: 11, padding: "3px 8px" }} onClick={() => setPendingFile(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {message && <p style={{ fontSize: 13, marginTop: 10 }}>{message}</p>}

        <ul style={{ marginTop: 16, paddingLeft: 0, listStyle: "none" }}>
          {files.map((f) => (
            <li key={f} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 0", borderBottom: "1px solid var(--border)", fontSize: 13,
            }}>
              <span style={{ fontFamily: "var(--font-mono)" }}>{f}</span>
              <button className="btn btn-danger" style={{ padding: "3px 10px", fontSize: 12 }} onClick={() => handleDelete(f)}>
                Remove
              </button>
            </li>
          ))}
          {files.length === 0 && <li style={{ color: "var(--text-muted)", fontSize: 13 }}>No documents yet.</li>}
        </ul>
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)" }}>Escalation Tickets</h3>
          <select value={ticketFilter} onChange={(e) => setTicketFilter(e.target.value)} style={{ width: "auto", fontSize: 12 }}>
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
        <ul style={{ marginTop: 12, paddingLeft: 0, listStyle: "none" }}>
          {tickets.map((t) => (
            <li key={t.ticket_uid} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong style={{ fontSize: 13 }}>{t.subject}</strong>
                <span className="pill" style={{
                  background: t.priority === "urgent" ? "var(--signal-amber-soft)" : "var(--signal-teal-soft)",
                  color: t.priority === "urgent" ? "#8a5a10" : "var(--signal-teal)",
                }}>{t.priority}</span>
              </div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                {t.category} · {new Date(t.created_at).toLocaleString("en-IN", {timeZone: "Asia/Kolkata",dateStyle: "medium",timeStyle: "short",})}
              </div>
              <select
                value={t.status}
                onChange={(e) => handleTicketStatus(t.ticket_uid, e.target.value)}
                style={{ marginTop: 6, fontSize: 12, width: "auto" }}
              >
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              {t.session_uid && (
                <button
                  className="btn"
                  style={{ marginTop: 6, marginLeft: 8, fontSize: 11, padding: "3px 8px" }}
                  onClick={() => setSummarySessionUid(t.session_uid)}
                >
                  ✨ View AI Summary
                </button>
              )}
              <button
                className="btn"
                style={{ marginTop: 6, marginLeft: 8, fontSize: 11, padding: "3px 8px" }}
                onClick={() => handleWhatsAppNotify(t.ticket_uid)}
              >
                💬 Notify via WhatsApp
              </button>
            </li>
          ))}
          {tickets.length === 0 && <li style={{ color: "var(--text-muted)", fontSize: 13 }}>No tickets.</li>}
        </ul>
      </div>
    </div>
    {previewFile && <KbFilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />}
    {summarySessionUid && (
      <SessionSummaryModal sessionUid={summarySessionUid} onClose={() => setSummarySessionUid(null)} />
    )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: System Status + live Model Selector
// ---------------------------------------------------------------------------
const PROVIDER_MODELS = {
  anthropic: ["claude-sonnet-4-6", "claude-opus-4-8", "claude-haiku-4-5-20251001"],
  groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
  gemini: ["gemini-1.5-flash", "gemini-1.5-pro"],
  ollama: ["llama3.2", "mistral", "phi3"],
};

function SystemStatusPanel() {
  const [status, setStatus] = useState(null);
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const load = useCallback(async () => {
    const s = await api.systemStatus();
    setStatus(s);
    setProvider(s.llm_provider);
    setModel(s.llm_model);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      await api.updateModel(provider, model);
      setSaveMsg("Applied — takes effect on the next chat message. (In-memory only; update your .env to persist across restarts.)");
      await load();
    } catch (e) {
      setSaveMsg(`Failed: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (!status) return <div className="text-sm text-slate-400">Loading system status…</div>;

  return (
    <div className="grid-2">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card">
        <div className="flex items-center gap-2 mb-3">
          <Cpu size={16} className="text-signal-blue" />
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>LLM Status</h3>
        </div>
        <StatusRow label="Provider" value={status.llm_provider} />
        <StatusRow label="Model" value={status.llm_model} mono />
        <StatusRow
          label="API key configured"
          value={status.llm_key_configured ? "Yes" : "No"}
          icon={status.llm_key_configured ? <CheckCircle2 size={13} className="text-signal-teal" /> : <XCircle size={13} className="text-signal-red" />}
        />
        <StatusRow label="Embedding model" value={status.embedding_model} mono />
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }} className="card">
        <div className="flex items-center gap-2 mb-3">
          <Database size={16} className="text-signal-purple" />
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Vector DB Status</h3>
        </div>
        <StatusRow label="Indexed chunks" value={status.vector_db_chunks} />
        <StatusRow label="Database type" value={status.database_url_type} />
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="card col-span-2" style={{ gridColumn: "1 / -1" }}>
        <div className="flex items-center gap-2 mb-1">
          <RefreshCw size={16} className="text-signal-blue" />
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Model Selector</h3>
        </div>
        <p className="text-[12px] text-slate-400 mb-3">
          Switch the active LLM provider/model live, without redeploying. Applies in-memory
          immediately; add the same values to <code>.env</code> to make them the default on restart.
        </p>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Provider</label>
            <select value={provider} onChange={(e) => { setProvider(e.target.value); setModel(PROVIDER_MODELS[e.target.value][0]); }} style={{ width: 160 }}>
              {Object.keys(PROVIDER_MODELS).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-mono text-slate-400 mb-1">Model</label>
            <select value={model} onChange={(e) => setModel(e.target.value)} style={{ width: 220 }}>
              {(PROVIDER_MODELS[provider] || []).map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Applying…" : "Apply"}
          </button>
        </div>
        {saveMsg && <p className="text-[12px] text-slate-500 mt-2">{saveMsg}</p>}
      </motion.div>
    </div>
  );
}

function StatusRow({ label, value, icon, mono }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700 last:border-0 text-[13px]">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className={`flex items-center gap-1.5 font-medium ${mono ? "font-mono text-[12px]" : ""}`}>
        {icon}
        {value}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: Prompt Editor
// ---------------------------------------------------------------------------
function PromptEditorPanel() {
  const [prompts, setPrompts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingAgent, setSavingAgent] = useState(null);

  const load = useCallback(async () => {
    const res = await api.listPrompts();
    setPrompts(res.prompts);
    setDrafts(Object.fromEntries(res.prompts.map((p) => [p.agent_name, p.current_prompt])));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (agentName) => {
    setSavingAgent(agentName);
    try {
      await api.updatePrompt(agentName, drafts[agentName]);
      await load();
    } finally {
      setSavingAgent(null);
    }
  };

  const handleReset = async (agentName) => {
    setSavingAgent(agentName);
    try {
      await api.resetPrompt(agentName);
      await load();
    } finally {
      setSavingAgent(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-[12px] text-slate-400 -mt-2">
        Edit each specialized agent's persona/system prompt live. Saved to disk, survives restarts.
        "Reset to default" restores the original hardcoded prompt.
      </p>
      {prompts.map((p) => (
        <div key={p.agent_name} className="card">
          <div className="flex items-center justify-between mb-2">
            <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 14, textTransform: "capitalize" }}>
              {p.agent_name.replace("_agent", "")} Agent
            </h3>
            {p.is_override && <span className="pill">customized</span>}
          </div>
          <textarea
            rows={4}
            value={drafts[p.agent_name] || ""}
            onChange={(e) => setDrafts((d) => ({ ...d, [p.agent_name]: e.target.value }))}
            style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}
          />
          <div className="flex gap-2 mt-2">
            <button className="btn btn-primary" onClick={() => handleSave(p.agent_name)} disabled={savingAgent === p.agent_name}>
              <Save size={13} style={{ display: "inline", marginRight: 5 }} />
              Save
            </button>
            {p.is_override && (
              <button className="btn" onClick={() => handleReset(p.agent_name)} disabled={savingAgent === p.agent_name}>
                <RotateCcw size={13} style={{ display: "inline", marginRight: 5 }} />
                Reset to default
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 4: Activity Log
// ---------------------------------------------------------------------------
function ActivityLogPanel() {
  const [logs, setLogs] = useState(null);

  useEffect(() => {
    api.activityLogs(30).then((r) => setLogs(r.logs));
  }, []);

  if (!logs) return <div className="text-sm text-slate-400">Loading activity…</div>;

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3">
        <Activity size={16} className="text-signal-teal" />
        <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Recent activity</h3>
      </div>
      {logs.length === 0 && <p className="text-sm text-slate-400">No activity yet.</p>}
      <ul className="space-y-0">
        {logs.map((log, i) => (
          <li key={i} className="flex items-start gap-2.5 py-2 border-b border-slate-100 dark:border-slate-700 last:border-0 text-[13px]">
            {log.type === "ticket" ? (
              <TicketIcon size={13} className="text-signal-amber mt-0.5 shrink-0" />
            ) : (
              <FileText size={13} className="text-signal-red mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-slate-700 dark:text-slate-200">{log.message}</p>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                {new Date(log.timestamp).toLocaleString("en-IN", {timeZone: "Asia/Kolkata",dateStyle: "medium",timeStyle: "short",})}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}