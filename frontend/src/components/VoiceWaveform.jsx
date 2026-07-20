import { motion } from "framer-motion";

/**
 * Purely visual — animates while `active` is true (recording or speaking).
 * Not a real amplitude analysis of your microphone/speech (see the note in
 * useVoice.js for why).
 */
export default function VoiceWaveform({ active, color = "#6366F1", bars = 5 }) {
  return (
    <div className="flex items-center gap-0.5 h-4" aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.span
          key={i}
          className="w-0.5 rounded-full"
          style={{ background: color }}
          animate={
            active
              ? { height: ["30%", "100%", "45%", "80%", "30%"] }
              : { height: "20%" }
          }
          transition={{
            duration: 0.9,
            repeat: active ? Infinity : 0,
            delay: i * 0.08,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
