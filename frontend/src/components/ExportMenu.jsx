import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, FileText, FileCode, File } from "lucide-react";

const FORMATS = [
  { key: "txt", label: "Plain text (.txt)", icon: FileText },
  { key: "md", label: "Markdown (.md)", icon: FileCode },
  { key: "pdf", label: "PDF (.pdf)", icon: File },
];

export default function ExportMenu({ onExport, disabled }) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handlePick = async (format) => {
    setExporting(format);
    try {
      await onExport(format);
    } finally {
      setExporting(null);
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        className="btn"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        title="Export conversation"
        aria-label="Export conversation"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Download size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            role="menu"
            className="absolute right-0 mt-1.5 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-soft py-1.5 z-20"
          >
            {FORMATS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                role="menuitem"
                onClick={() => handlePick(key)}
                disabled={exporting !== null}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-left"
              >
                <Icon size={14} className="text-slate-400" />
                {exporting === key ? "Exporting…" : label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
