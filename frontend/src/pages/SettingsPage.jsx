import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Sliders, Save, RotateCcw, Info } from "lucide-react";
import * as api from "../services/api";

const DEFAULTS = { temperature: 0.4, top_p: 1.0, max_tokens: 1024 };

function ParamSlider({ label, description, value, min, max, step, onChange, unit = "" }) {
  return (
    <div className="mb-5">
      <div className="flex items-baseline justify-between mb-1">
        <label className="text-[13px] font-medium text-slate-700 dark:text-slate-200">{label}</label>
        <span className="font-mono text-[12px] text-signal-blue dark:text-signal-blue">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-signal-blue"
        aria-label={label}
      />
      <p className="text-[11px] text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default function SettingsPage() {
  const [params, setParams] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const res = await api.getGenerationParams();
    setParams(res);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      await api.updateGenerationParams(params);
      setMessage("Applied — takes effect on the next chat message. Add these values to .env to persist across restarts.");
    } catch (e) {
      setMessage(`Failed: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => setParams(DEFAULTS);

  if (!params) return <div className="content-scroll text-sm text-slate-400">Loading settings…</div>;

  return (
    <div className="content-scroll">
      <h2 style={{ fontFamily: "var(--font-display)", marginTop: 0 }}>Settings</h2>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card max-w-lg">
        <div className="flex items-center gap-2 mb-1">
          <Sliders size={16} className="text-signal-blue" />
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 15 }}>Generation parameters</h3>
        </div>
        <p className="text-[12px] text-slate-400 mb-4">
          Controls the creativity/randomness of customer-facing agent replies. Doesn't affect
          intent detection, translation, or summaries — those stay deterministic on purpose.
        </p>

        <ParamSlider
          label="Temperature"
          description="Lower = more focused and predictable. Higher = more varied and creative."
          value={params.temperature}
          min={0} max={2} step={0.1}
          onChange={(v) => setParams((p) => ({ ...p, temperature: v }))}
        />
        <ParamSlider
          label="Top P"
          description="Nucleus sampling — lower values restrict responses to the most likely words."
          value={params.top_p}
          min={0.1} max={1} step={0.05}
          onChange={(v) => setParams((p) => ({ ...p, top_p: v }))}
        />
        <ParamSlider
          label="Max tokens"
          description="Maximum length of a single agent reply."
          value={params.max_tokens}
          min={64} max={4096} step={64}
          onChange={(v) => setParams((p) => ({ ...p, max_tokens: v }))}
        />

        <div className="flex gap-2 mt-2">
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={13} style={{ display: "inline", marginRight: 5 }} />
            {saving ? "Applying…" : "Apply"}
          </button>
          <button className="btn" onClick={handleReset}>
            <RotateCcw size={13} style={{ display: "inline", marginRight: 5 }} />
            Reset to defaults
          </button>
        </div>
        {message && (
          <div className="flex items-start gap-1.5 mt-3 text-[12px] text-slate-500 dark:text-slate-400">
            <Info size={13} className="mt-0.5 shrink-0" />
            <span>{message}</span>
          </div>
        )}
      </motion.div>

      <p className="text-[12px] text-slate-400 mt-4 max-w-lg">
        Looking for LLM provider/model selection? That's under{" "}
        <Link to="/admin" className="text-signal-blue hover:underline">Admin Dashboard → System Status</Link>.
      </p>
    </div>
  );
}