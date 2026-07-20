import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, Sparkles, Copy, Check } from "lucide-react";
import * as api from "../services/api";

/**
 * The AI summary generation itself was already built (summary_service.py,
 * /api/admin/sessions/{id}/summary) — this was the missing piece: a way to
 * actually trigger and view it from the Admin UI.
 */
export default function SessionSummaryModal({ sessionUid, onClose }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!sessionUid) return;
    setLoading(true);
    setError(null);
    api.sessionSummary(sessionUid)
      .then((res) => setSummary(res.summary))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [sessionUid]);

  const handleCopy = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!sessionUid) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft w-full max-w-md p-5"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-signal-purple" />
            <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>AI Conversation Summary</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {loading && <p className="text-sm text-slate-400">Generating summary…</p>}
        {error && <p className="text-sm text-signal-red">Failed to generate summary: {error}</p>}
        {!loading && !error && summary && (
          <>
            <p className="text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {summary}
            </p>
            <button
              onClick={handleCopy}
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-slate-500 hover:text-signal-blue"
            >
              {copied ? <Check size={13} className="text-signal-teal" /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy summary"}
            </button>
          </>
        )}
        {!loading && !error && !summary && (
          <p className="text-sm text-slate-400">No summary available for this conversation.</p>
        )}
      </motion.div>
    </div>
  );
}