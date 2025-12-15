"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

type VoiceInteractionOptions = {
  onSilence?: (text: string) => void;
  onStop?: (text: string) => void;
  defaultLang?: "es-ES" | "en-US";
};

type VoiceInteraction = {
  transcript: string;
  listening: boolean;
  supported: boolean;
  toggleListening: () => void;
  reset: () => void;
  speak: (text: string) => void;
  detectLang: (text: string) => "es-ES" | "en-US";
  ttsActive: boolean;
};

export function useVoiceInteraction(options: VoiceInteractionOptions = {}): VoiceInteraction {
  const { onSilence, onStop, defaultLang = "es-ES" } = options;
  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();
  const [ttsActive, setTtsActive] = useState(false);
  const [supported] = useState(() => !!browserSupportsSpeechRecognition);
  const lastTranscriptRef = useRef<string>("");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const detectLang = (text: string): "es-ES" | "en-US" => {
    const lowered = text.toLowerCase();
    const spanishSignals = [" el ", " la ", " de ", " que ", " y ", " un ", " una ", " los ", " las ", "¿", "¡", "ñ"];
    const score = spanishSignals.reduce((acc, token) => (lowered.includes(token) ? acc + 1 : acc), 0);
    return score >= 2 || /[¿¡ñáéíóúü]/i.test(text) ? "es-ES" : "en-US";
  };

  const speak = (text: string) => {
    if (typeof window === "undefined" || !text.trim()) return;
    try {
      const lang = detectLang(text);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.onstart = () => setTtsActive(true);
      utterance.onend = () => setTtsActive(false);
      utterance.onerror = () => setTtsActive(false);
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error("TTS failed", err);
      setTtsActive(false);
    }
  };

  const toggleListening = () => {
    if (!supported) return;
    if (listening) {
      window.speechSynthesis.cancel();
      SpeechRecognition.stopListening();
      const textToSend = lastTranscriptRef.current.trim() || transcript.trim();
      if (textToSend && onStop) {
        onStop(textToSend);
        resetTranscript();
        lastTranscriptRef.current = "";
      }
    } else {
      resetTranscript();
      lastTranscriptRef.current = "";
      SpeechRecognition.startListening({ continuous: true, language: defaultLang });
    }
  };

  useEffect(() => {
    if (!listening) {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      return;
    }
    if (transcript !== lastTranscriptRef.current) {
      lastTranscriptRef.current = transcript;
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = setTimeout(() => {
        const textToSend = lastTranscriptRef.current.trim();
        if (textToSend && onSilence) {
          onSilence(textToSend);
          resetTranscript();
          lastTranscriptRef.current = "";
        }
      }, 2500);
    }
    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    };
  }, [transcript, listening, onSilence, resetTranscript]);

  return {
    transcript,
    listening,
    supported,
    toggleListening,
    reset: resetTranscript,
    speak,
    detectLang,
    ttsActive,
  };
}
