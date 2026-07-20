import { Mic } from "lucide-react";
import VoiceWaveform from "./VoiceWaveform";

/**
 * Presentational — receives recording state/controls as props so ChatWindow
 * can share a single useVoice() instance across both recording (this
 * button) and speaking (VoiceControlBar), rather than each creating its own.
 */
export default function VoiceButton({ isRecording, onStart, onStop, sttSupported }) {
  if (!sttSupported) return null;

  return (
    <button
      type="button"
      className={`icon-btn ${isRecording ? "recording" : ""}`}
      onClick={() => (isRecording ? onStop() : onStart())}
      title={isRecording ? "Stop recording" : "Speak your message"}
      aria-label={isRecording ? "Stop voice recording" : "Start voice recording"}
      aria-pressed={isRecording}
    >
      {isRecording ? <VoiceWaveform active bars={3} color="#fff" /> : <Mic size={16} />}
    </button>
  );
}
