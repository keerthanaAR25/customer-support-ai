import { useState, useRef, useCallback, useEffect } from "react";

/**
 * BONUS: Voice-enabled customer support — speech-to-text (recording) and
 * text-to-speech (speaking), with pause/resume/stop, speed control, and
 * voice selection, all via the browser's native Web Speech API. No external
 * voice API/key required.
 *
 * Note on the waveform: the Web Speech API does not expose real audio
 * amplitude data. The waveform animation (VoiceWaveform.jsx) is a visual
 * indicator driven by isRecording/isSpeaking state, not a live analysis of
 * your actual voice volume — getting true amplitude would require a
 * separate getUserMedia + AnalyserNode pipeline, out of scope here.
 */
export function useVoice(onTranscript) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voices, setVoices] = useState([]);
  const [sttSupported] = useState(() => "webkitSpeechRecognition" in window || "SpeechRecognition" in window);
  const [ttsSupported] = useState(() => "speechSynthesis" in window);

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);

  // Voice list loads asynchronously in most browsers — listen for the event
  // in addition to an immediate check.
  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, [ttsSupported]);

  const startRecording = useCallback((lang = "en-US") => {
    if (!sttSupported) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      onTranscript(transcript);
    };
    recognition.onend = () => setIsRecording(false);
    recognition.onerror = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }, [onTranscript, sttSupported]);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  }, []);

  const speak = useCallback((text, { rate = 1.0, voiceURI = null } = {}) => {
    if (!ttsSupported || !text) return;
    window.speechSynthesis.cancel(); // stop anything currently playing

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    if (voiceURI) {
      const match = voices.find((v) => v.voiceURI === voiceURI);
      if (match) utterance.voice = match;
    }
    utterance.onstart = () => { setIsSpeaking(true); setIsPaused(false); };
    utterance.onend = () => { setIsSpeaking(false); setIsPaused(false); };
    utterance.onerror = () => { setIsSpeaking(false); setIsPaused(false); };
    utterance.onpause = () => setIsPaused(true);
    utterance.onresume = () => setIsPaused(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [ttsSupported, voices]);

  const pauseSpeaking = useCallback(() => {
    if (ttsSupported && isSpeaking) window.speechSynthesis.pause();
  }, [ttsSupported, isSpeaking]);

  const resumeSpeaking = useCallback(() => {
    if (ttsSupported) window.speechSynthesis.resume();
  }, [ttsSupported]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, [ttsSupported]);

  return {
    isRecording, startRecording, stopRecording, sttSupported,
    isSpeaking, isPaused, speak, pauseSpeaking, resumeSpeaking, stopSpeaking,
    voices, ttsSupported,
  };
}
