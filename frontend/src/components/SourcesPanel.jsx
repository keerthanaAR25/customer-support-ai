import { motion, AnimatePresence } from "framer-motion";
import { FileText, ChevronDown } from "lucide-react";
import { useState } from "react";

const LABELS = {
  "faq.txt": "FAQ",
  "refund_policy.txt": "Refund Policy",
  "shipping_policy.txt": "Shipping Policy",
  "warranty.txt": "Warranty",
  "user_manual.txt": "User Manual",
  "pricing.txt": "Pricing & Plans",
};

export default function SourcesPanel({ sources = [] }) {
  const [open, setOpen] = useState(false);
  if (!sources?.length) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-signal-blue transition-colors"
      >
        <FileText size={12} />
        {sources.length} source{sources.length > 1 ? "s" : ""}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.15 }}>
          <ChevronDown size={12} />
        </motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {sources.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300"
                  title={s}
                >
                  📄 {LABELS[s] || s}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}