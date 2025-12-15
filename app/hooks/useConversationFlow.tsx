"use client";

import "regenerator-runtime/runtime";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition";

type QuestionKey = "name" | "age" | "location" | "degree" | "branch" | "subjects";

type ConversationPhase = "idle" | "speaking" | "listening" | "loading" | "parentForm";

type Question = {
  key: QuestionKey;
  label: string;
  fallbackPrompt: string;
};

type Answers = Partial<Record<QuestionKey, string>>;

type ConversationContextValue = {
  assistantText: string;
  currentQuestion: Question | null;
  error: string | null;
  hasStarted: boolean;
  listening: boolean;
  parentFormReady: boolean;
  phase: ConversationPhase;
  responses: Answers;
  startConversation: () => void;
  streamingText: string;
  transcript: string;
  visualizerActive: boolean;
};

const questions: Question[] = [
  { key: "name", label: "nombre", fallbackPrompt: "Hola, me llamo Clara. ¿Cómo te llamas?" },
  { key: "age", label: "edad", fallbackPrompt: "Gracias. ¿Cuántos años tienes?" },
  { key: "location", label: "ciudad y país", fallbackPrompt: "¿En qué ciudad y país vives?" },
  {
    key: "degree",
    label: "curso o año actual",
    fallbackPrompt: "¿En qué curso o año escolar estás ahora?",
  },
  { key: "branch", label: "itinerario o rama", fallbackPrompt: "¿Qué itinerario o rama sigues? ¿Ciencias, Artes, etc.?" },
  { key: "subjects", label: "asignaturas", fallbackPrompt: "Enumera las asignaturas principales en las que quieres ayuda." },
];

const ConversationFlowContext = createContext<ConversationContextValue | null>(null);

export function ConversationFlowProvider({ children }: { children: ReactNode }) {
  const [hasStarted, setHasStarted] = useState(false);
  const [phase, setPhase] = useState<ConversationPhase>("idle");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [assistantText, setAssistantText] = useState("");
  const [streamingText, setStreamingText] = useState("");
  const [responses, setResponses] = useState<Answers>({});
  const [visualizerActive, setVisualizerActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { transcript, listening, resetTranscript, browserSupportsSpeechRecognition } =
    useSpeechRecognition();

  const currentQuestion = useMemo(() => questions[currentQuestionIndex] ?? null, [currentQuestionIndex]);

  const speak = useCallback(async (text: string) => {
    if (typeof window === "undefined") return;
    return new Promise<void>((resolve) => {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "es-ES";
        utterance.onstart = () => setVisualizerActive(true);
        utterance.onend = () => {
          setVisualizerActive(false);
          resolve();
        };
        utterance.onerror = () => {
          setVisualizerActive(false);
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error(err);
        resolve();
      }
    });
  }, []);

  const fetchAndStream = useCallback(async (prompt: string, context?: Answers) => {
    setStreamingText("");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, context }),
    });

    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => "");
      throw new Error(`AI route unavailable (${res.status}) ${detail || ""}`.trim());
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value);
      fullText += chunk;
      setStreamingText((prev) => prev + chunk);
    }

    setAssistantText(fullText.trim());
    return fullText.trim();
  }, []);

  const startListening = useCallback(() => {
    resetTranscript();
    setPhase("listening");
    SpeechRecognition.startListening({ continuous: true, language: "es-ES" });
  }, [resetTranscript]);

  const askNextQuestion = useCallback(
    async (nextIndex: number, nextResponses: Answers) => {
      if (nextIndex >= questions.length) {
        setPhase("speaking");
        const closingLine = "Thank you. Now I need to ask your parents a few questions.";
        setAssistantText(closingLine);
        setStreamingText(closingLine);
        await speak(closingLine);
        SpeechRecognition.stopListening();
        setPhase("parentForm");
        return;
      }

      setCurrentQuestionIndex(nextIndex);
      setPhase("loading");
      const nextQuestion = questions[nextIndex];

      const aiPrompt = [
        "Haz la siguiente pregunta de incorporación para un estudiante en español.",
        "Menos de 35 palabras. Tono calmado y amable.",
        `Pregunta específicamente por su ${nextQuestion.label}.`,
      ].join(" ");

      let aiResponse = nextQuestion.fallbackPrompt;

      try {
        aiResponse = await fetchAndStream(aiPrompt, nextResponses);
      } catch (err) {
        console.error(err);
        setError("Unable to reach Clara right now. Falling back to scripted prompts.");
        setAssistantText(nextQuestion.fallbackPrompt);
        setStreamingText(nextQuestion.fallbackPrompt);
      }

      setPhase("speaking");
      await speak(aiResponse || nextQuestion.fallbackPrompt);
      startListening();
    },
    [fetchAndStream, speak, startListening]
  );

  const finalizeAnswer = useCallback(
    async (rawAnswer: string) => {
      const answer = rawAnswer.trim();
      if (!answer || !currentQuestion) return;
      SpeechRecognition.stopListening();
      resetTranscript();

      const updatedResponses: Answers = { ...responses, [currentQuestion.key]: answer };
      setResponses(updatedResponses);

      const nextIndex = currentQuestionIndex + 1;
      await askNextQuestion(nextIndex, updatedResponses);
    },
    [askNextQuestion, currentQuestion, currentQuestionIndex, resetTranscript, responses]
  );

  const startConversation = useCallback(async () => {
    if (!browserSupportsSpeechRecognition) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    setHasStarted(true);
    setCurrentQuestionIndex(0);
    setPhase("speaking");
    const introLine =
      "Hola, soy Clara, tu tutora de IA. Necesito hacerte algunas preguntas para crear tu plan de estudio. Primero, ¿cómo te llamas?";
    setAssistantText(introLine);
    setStreamingText(introLine);
    await speak(introLine);
    startListening();
  }, [browserSupportsSpeechRecognition, speak, startListening]);

  useEffect(() => {
    if (phase !== "listening" || !transcript.trim()) return undefined;

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }

    silenceTimerRef.current = setTimeout(() => {
      finalizeAnswer(transcript);
    }, 3000);

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [finalizeAnswer, phase, transcript]);

  useEffect(() => {
    return () => {
      SpeechRecognition.stopListening();
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, []);

  const value = useMemo(
    () => ({
      assistantText,
      currentQuestion,
      error,
      hasStarted,
      listening,
      parentFormReady: phase === "parentForm",
      phase,
      responses,
      startConversation,
      streamingText,
      transcript,
      visualizerActive,
    }),
    [
      assistantText,
      currentQuestion,
      error,
      hasStarted,
      listening,
      phase,
      responses,
      startConversation,
      streamingText,
      transcript,
      visualizerActive,
    ]
  );

  return <ConversationFlowContext.Provider value={value}>{children}</ConversationFlowContext.Provider>;
}

export function useConversationFlow() {
  const ctx = useContext(ConversationFlowContext);
  if (!ctx) {
    throw new Error("useConversationFlow must be used inside ConversationFlowProvider");
  }
  return ctx;
}
