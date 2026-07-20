import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, FileText } from "lucide-react";

/**
 * Previews a File object (pre-upload) or an indexed KB filename (post-upload,
 * fetched from the knowledge_base/ static path is not exposed by the API,
 * so post-upload preview works for text-based files whose content we can
 * still read from the File object cached at selection time).
 */
export default function KbFilePreviewModal({ file, onClose }) {
  const [textContent, setTextContent] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const isPdf = file?.type === "application/pdf" || file?.name?.toLowerCase().endsWith(".pdf");
  const isText = file?.name?.toLowerCase().match(/\.(txt|md)$/);

  useEffect(() => {
    if (!file) return;
    if (isPdf) {
      const url = URL.createObjectURL(file);
      setPdfUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    if (isText) {
      const reader = new FileReader();
      reader.onload = (e) => setTextContent(e.target.result);
      reader.readAsText(file);
    }
  }, [file]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!file) return null;

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-soft w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={15} className="text-signal-blue shrink-0" />
            <span className="font-mono text-[13px] truncate">{file.name}</span>
            <span className="text-[11px] text-slate-400 shrink-0">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="Close preview">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {isPdf && pdfUrl && (
            <iframe src={pdfUrl} title="PDF preview" className="w-full h-[55vh] rounded-lg border border-slate-200 dark:border-slate-700" />
          )}
          {isText && (
            <pre className="text-[12.5px] whitespace-pre-wrap font-mono text-slate-700 dark:text-slate-300">
              {textContent ?? "Loading…"}
            </pre>
          )}
          {!isPdf && !isText && (
            <p className="text-sm text-slate-400">No preview available for this file type — it will still upload and index normally.</p>
          )}
        </div>
      </motion.div>
    </div>
  );
}