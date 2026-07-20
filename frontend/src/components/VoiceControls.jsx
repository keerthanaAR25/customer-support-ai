import { useState } from "react";
import { Volume2, Pause, Play, Square } from "lucide-react";
import VoiceWaveform from "./VoiceWaveform";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

/**
 * Voice playback control bar: read-aloud trigger, pause/resume/stop while
 * speaking, and an expandable panel for speed + voice selection.
 * `voice` is the object returned by useVoice() — passed down so ChatWindow
 * only needs a single voice hook instance shared across the page.
 */
export default function VoiceControlBar({ text, voice }) {
  const {
    isSpeaking, isPaused, speak, pauseSpeaking, resumeSpeaking, stopSpeaking,
    voices, ttsSupported,
  } = voice;
  const [rate, setRate] = useState(1);
  const [voiceURI, setVoiceURI] = useState("");
  const [expanded, setExpanded] = useState(false);

  if (!ttsSupported) return null;

  const englishVoices = voices.filter((v) => v.lang?.startsWith("en")).slice(0, 8);

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {!isSpeaking && (
        <button
          className="btn"
          style={{ fontSize: 12 }}
          onClick={() => speak(text, { rate, voiceURI: voiceURI || null })}
          aria-label="Read reply aloud"
        >
          <Volume2 size={13} style={{ display: "inline", marginRight: 5 }} />
          Read aloud
        </button>
      )}

      {isSpeaking && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-signal-blue-soft dark:bg-signal-blue-soft">
          <VoiceWaveform active={!isPaused} color="#6366F1" bars={4} />
          <button
            onClick={isPaused ? resumeSpeaking : pauseSpeaking}
            className="p-1 rounded hover:bg-signal-blue-soft dark:hover:bg-signal-blue-soft"
            aria-label={isPaused ? "Resume speaking" : "Pause speaking"}
          >
            {isPaused ? <Play size={13} /> : <Pause size={13} />}
          </button>
          <button
            onClick={stopSpeaking}
            className="p-1 rounded hover:bg-signal-blue-soft dark:hover:bg-signal-blue-soft"
            aria-label="Stop speaking"
          >
            <Square size={12} />
          </button>
        </div>
      )}

      <button
        className="text-[11px] text-slate-400 hover:text-signal-blue underline-offset-2 hover:underline"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        {expanded ? "Hide voice options" : "Voice options"}
      </button>

      {expanded && (
        <div className="flex items-center gap-2 w-full mt-1">
          <label className="text-[11px] text-slate-400">Speed</label>
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))} style={{ width: "auto", fontSize: 11, padding: "4px 6px" }}>
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>

          {englishVoices.length > 0 && (
            <>
              <label className="text-[11px] text-slate-400">Voice</label>
              <select value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} style={{ width: "auto", fontSize: 11, padding: "4px 6px" }}>
                <option value="">Default</option>
                {englishVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>
                ))}
              </select>
            </>
          )}
        </div>
      )}
    </div>
  );
}