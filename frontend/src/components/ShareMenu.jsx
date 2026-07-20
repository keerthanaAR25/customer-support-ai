import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share2, Mail, MessageCircle, Check } from "lucide-react";
import * as api from "../services/api";

/**
 * Email integration: sends the transcript via the backend (uses your real
 * SMTP config — logs instead of sending if not configured, same dev-mode
 * safety as ticket notification emails).
 *
 * WhatsApp integration: uses the standard wa.me share-link pattern — opens
 * the customer's own WhatsApp with the conversation pre-filled. This is a
 * genuine, widely-used WhatsApp integration pattern that needs zero backend
 * credentials to demo (separate from the admin-side Twilio notify action
 * in the Admin Dashboard, which sends FROM the business TO a customer).
 */
export default function ShareMenu({ messages, sessionId, isLoggedIn }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(null); // {type: 'email'|'whatsapp', message: string}
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleEmail = async () => {
    if (!isLoggedIn) {
      setStatus({ type: "email", message: "Log in to email yourself a copy." });
      return;
    }
    setStatus({ type: "email", message: "Sending…" });
    try {
      const res = await api.emailTranscript(sessionId);
      setStatus({ type: "email", message: res.message });
    } catch (e) {
      setStatus({ type: "email", message: `Failed: ${e.message}` });
    }
  };

  const handleWhatsApp = () => {
    const text = messages
      .map((m) => `${m.role === "user" ? "You" : "Nova AI"}: ${m.content}`)
      .join("\n\n")
      .slice(0, 3500); // WhatsApp share links have a practical length limit
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        className="btn"
        onClick={() => setOpen((o) => !o)}
        disabled={!messages.length}
        title="Share conversation"
        aria-label="Share conversation"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Share2 size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            role="menu"
            className="absolute right-0 mt-1.5 w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-soft py-1.5 z-20"
          >
            <button
              role="menuitem"
              onClick={handleEmail}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left"
            >
              <Mail size={14} className="text-slate-400" />
              Email me this chat
            </button>
            <button
              role="menuitem"
              onClick={handleWhatsApp}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left"
            >
              <MessageCircle size={14} className="text-slate-400" />
              Share via WhatsApp
            </button>
            {status?.type === "email" && (
              <p className="px-3 pt-1.5 text-[11px] text-slate-400 flex items-center gap-1">
                {status.message.startsWith("Email sent") && <Check size={11} className="text-signal-teal" />}
                {status.message}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}