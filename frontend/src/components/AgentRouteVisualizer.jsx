import { motion, AnimatePresence } from "framer-motion";
import { Workflow } from "lucide-react";
import { useState } from "react";

const ALL_AGENTS = [
  { key: "billing_agent", label: "Billing" },
  { key: "technical_agent", label: "Technical" },
  { key: "product_agent", label: "Product" },
  { key: "complaint_agent", label: "Complaint" },
  { key: "faq_agent", label: "FAQ" },
];

/**
 * Shows the real routing path for this specific message:
 * Intent Detection -> Agent Router -> [invoked agents highlighted] -> Response Aggregator
 * Built entirely from data the backend already returns (intents, agents_invoked) —
 * no fabricated steps.
 */
export default function AgentRouteVisualizer({ intents = [], agentsInvoked = [] }) {
  const [open, setOpen] = useState(false);

  if (!agentsInvoked?.length) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-signal-blue transition-colors"
      >
        <Workflow size={12} />
        {open ? "Hide routing" : "Show routing"}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-2 flex flex-wrap items-center gap-1.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] font-mono">
              <Step label="Intent" />
              <Arrow />
              {intents.map((i) => (
                <span key={i} className="px-2 py-0.5 rounded-full bg-signal-blue-soft dark:bg-signal-blue-soft text-signal-blue dark:text-signal-blue">
                  {i}
                </span>
              ))}
              <Arrow />
              <Step label="Router" />
              <Arrow />
              {ALL_AGENTS.map((a) => {
                const active = agentsInvoked.includes(a.key);
                return (
                  <motion.span
                    key={a.key}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: active ? 1 : 0.35 }}
                    transition={{ delay: 0.05 }}
                    className={`px-2 py-0.5 rounded-full border ${
                      active
                        ? "bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-transparent shadow-sm"
                        : "border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {a.label}
                  </motion.span>
                );
              })}
              <Arrow />
              <Step label="Aggregator" />
              <Arrow />
              <Step label="Response" highlight />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Step({ label, highlight }) {
  return (
    <span className={`px-2 py-0.5 rounded-full ${highlight ? "bg-signal-teal-soft dark:bg-signal-teal/20 text-signal-teal" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
      {label}
    </span>
  );
}

function Arrow() {
  return <span className="text-slate-300 dark:text-slate-600">→</span>;
}