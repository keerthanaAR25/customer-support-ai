import { useState } from "react";
import { Copy, Check, ThumbsUp, ThumbsDown, RotateCcw } from "lucide-react";
import * as api from "../services/api";

export default function MessageActions({ content, sessionId, isLast, onRegenerate }) {
  const [copied, setCopied] = useState(false);
  const [voted, setVoted] = useState(null); // "up" | "down" | null

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleVote = async (direction) => {
    setVoted(direction);
    if (!sessionId) return;
    // Reuses the existing /api/chat/feedback endpoint (rating 1-5) — no backend change.
    try {
      await api.sendFeedback(sessionId, direction === "up" ? 5 : 1);
    } catch {
      /* non-blocking */
    }
  };

  return (
    <div className="flex items-center gap-1 mt-1.5">
      <button
        onClick={handleCopy}
        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        title="Copy response"
        aria-label="Copy response"
      >
        {copied ? <Check size={13} className="text-signal-teal" /> : <Copy size={13} />}
      </button>
      <button
        onClick={() => handleVote("up")}
        className={`p-1.5 rounded-md transition-colors ${voted === "up" ? "text-signal-teal bg-signal-teal-soft dark:bg-signal-teal/10" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"}`}
        title="Good response"
        aria-label="Thumbs up"
      >
        <ThumbsUp size={13} />
      </button>
      <button
        onClick={() => handleVote("down")}
        className={`p-1.5 rounded-md transition-colors ${voted === "down" ? "text-signal-red bg-signal-red-soft dark:bg-signal-red/10" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"}`}
        title="Poor response"
        aria-label="Thumbs down"
      >
        <ThumbsDown size={13} />
      </button>
      {isLast && onRegenerate && (
        <button
          onClick={onRegenerate}
          className="flex items-center gap-1 p-1.5 px-2 rounded-md text-slate-400 hover:text-signal-blue dark:hover:text-signal-blue hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-[11px]"
          title="Regenerate response"
        >
          <RotateCcw size={12} /> Regenerate
        </button>
      )}
    </div>
  );
}