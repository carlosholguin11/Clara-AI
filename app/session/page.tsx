"use client";
import "regenerator-runtime/runtime";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { HttpChatTransport } from "ai";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Mic } from "lucide-react";
import AudioVisualizer from "../components/AudioVisualizer";
import { useVoiceInteraction } from "../hooks/useVoiceInteraction";

type Visual = {
  type: "text" | "latex" | "shape";
  content: string;
  position?: "center" | "top";
};

type CanvasState = {
  visuals: Visual[];
  explanation: string;
};

const defaultSystemPrompt =
  "You are a bilingual tutor. If the user speaks Spanish, reply in perfect Spanish. If English, reply in English. Never mix languages unless teaching a translation. Use the canvas tool to visualize every concept you explain.";

function buildSystemPrompt(context: unknown): string {
  const ctx = JSON.stringify(context ?? {});
  return [
    "You are a bilingual tutor. If the user speaks Spanish, reply in perfect Spanish. If English, reply in English. Never mix languages unless teaching a translation.",
    "You are Clara, an expert tutor. CONTEXT: ",
    ctx,
    "Your Goal: Teach the subject interactively.",
    "Rules:",
    "1. Start by assessing knowledge.",
    "2. Use the 'canvas' tool to display EVERYTHING. Do not just speak.",
    "3. If the profile says 'Visual Learner', use diagrams.",
    "4. Be funny/metaphorical if the profile matches.",
  ].join(" ");
}

export default function SessionPage() {
  const [systemPrompt, setSystemPrompt] = useState<string | null>(null);
  const [canvas, setCanvas] = useState<CanvasState>({ visuals: [], explanation: "" });
  const [inputValue, setInputValue] = useState("");
  const [mounted, setMounted] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);
  const listeningStartedRef = useRef(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const { listening, supported, transcript, toggleListening, reset: resetTranscript, speak, detectLang, ttsActive } =
    useVoiceInteraction({
      onSilence: (text) => {
        sendMessage({ text });
        setInputValue("");
      },
      onStop: (text) => {
        sendMessage({ text });
        setInputValue("");
      },
      defaultLang: "es-ES",
    });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("studentContext") : null;
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setSystemPrompt(buildSystemPrompt(parsed));
      } catch {
        setSystemPrompt(defaultSystemPrompt);
      }
    } else {
      setSystemPrompt(defaultSystemPrompt);
    }
  }, []);

  const transport = useMemo(
    () => new (HttpChatTransport as unknown as { new (opts: any): any })({ api: "/api/session" }),
    []
  );

  const { messages, sendMessage, status, setMessages } = useChat({
    id: "session",
    transport: transport as any,
    onToolCall: async ({ toolCall }) => {
      if (toolCall.toolName !== "updateCanvas") return;
      const args = (toolCall as any).args || {};
      setCanvas({
        visuals: args.visuals || [],
        explanation: args.explanation || "",
      });
    },
  });

  // auto-start lesson once prompt ready (only once)
  useEffect(() => {
    if (!mounted || !systemPrompt || bootstrapped) return;
    setMessages([
      {
        id: "system",
        role: "system",
        content: [{ type: "text", text: systemPrompt ?? defaultSystemPrompt }],
      } as any,
    ]);
    const stored = typeof window !== "undefined" ? localStorage.getItem("studentContext") : null;
    const context = stored ? stored : "{}";
    sendMessage({
      role: "user",
      content: [
        {
          type: "text",
          text: `The session has started. The student is here. Based on their profile ${context}, start the lesson immediately. Explain the first concept using visuals.`,
        },
      ],
      metadata: { hidden: true },
    } as any);
    setBootstrapped(true);
  }, [mounted, systemPrompt, bootstrapped, sendMessage, setMessages]);

  // auto-start listening once on mount if supported
  useEffect(() => {
    if (!mounted) return;
    if (supported && !listeningStartedRef.current) {
      listeningStartedRef.current = true;
      toggleListening();
    }
  }, [mounted, supported, toggleListening]);

  useEffect(() => {
    setInputValue(transcript);
  }, [transcript]);

  const lastAssistantIdRef = useRef<string | null>(null);
  useEffect(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastAssistant) return;
    const lastId = (lastAssistant as any).id || `${messages.length}-${lastAssistant.role}`;
    if (lastAssistantIdRef.current === lastId) return;
    lastAssistantIdRef.current = lastId;
    const content = (lastAssistant as any).content || (lastAssistant as any).text || "";
    if (typeof content === "string") {
      speak(content);
    } else if (Array.isArray(content)) {
      const text = content
        .map((part) => (part.text ? part.text : part.content || ""))
        .join(" ")
        .trim();
      speak(text);
    }
  }, [messages, speak]);

  // auto send transcript on stop
  useEffect(() => {
    if (!listening && transcript.trim()) {
      // silence handler already handles sending; no-op here
      return;
    }
  }, [listening, transcript]);

  const isLoading = status === "streaming" || status === "submitted";
  const safeInput = inputValue ?? "";
  const displayedMessages = useMemo(
    () =>
      messages.filter(
        (msg) =>
          !((msg as any).metadata?.hidden) &&
          (msg.role === "assistant" || msg.role === "user")
      ),
    [messages]
  );

  const handleSend = (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!safeInput.trim()) return;
    sendMessage({ text: safeInput });
    setInputValue("");
    resetTranscript();
  };

  const handleMicClick = () => {
    if (!mounted || !supported) return;
    toggleListening();
  };

  const renderVisual = (visual: Visual, index: number) => {
    const position =
      visual.position === "top"
        ? "items-start justify-center text-center"
        : "items-center justify-center text-center";

    if (visual.type === "latex") {
      return (
        <motion.div
          key={`${visual.content}-${index}`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          className={`flex ${position}`}
        >
          <div className="prose prose-invert max-w-4xl text-3xl">
            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
              {visual.content}
            </ReactMarkdown>
          </div>
        </motion.div>
      );
    }

    if (visual.type === "shape") {
      return (
        <motion.div
          key={`${visual.content}-${index}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className={`flex ${position}`}
        >
          <div className="flex h-48 w-48 items-center justify-center rounded-full border-4 border-white/30 text-xl font-semibold uppercase tracking-[0.2em] text-white">
            {visual.content}
          </div>
        </motion.div>
      );
    }

    return (
      <motion.div
        key={`${visual.content}-${index}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className={`flex ${position}`}
      >
        <p className="max-w-5xl text-center text-4xl font-semibold text-white md:text-5xl">
          {visual.content}
        </p>
      </motion.div>
    );
  };

  return (
    <div className="relative min-h-screen bg-black text-white">
      <div className="absolute inset-0 flex items-center justify-center px-6 py-10">
        <div className="w-full">
          <AnimatePresence mode="wait">
            {canvas.visuals.length > 0 ? (
              canvas.visuals.map((visual, idx) => renderVisual(visual, idx))
            ) : (
              <motion.p
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center text-3xl font-medium text-white/60"
              >
                Clara will fill the blackboard with visuals and formulas.
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {canvas.explanation && (
              <motion.p
                key={canvas.explanation}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-8 text-center text-lg text-white/70"
              >
                {canvas.explanation}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="fixed bottom-6 right-6 flex items-center gap-3">
        <button
          onClick={handleMicClick}
          className={`flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition hover:-translate-y-0.5 ${
            listening ? "bg-red-600 text-white animate-pulse" : "bg-white text-black"
          }`}
          title={
            mounted && supported
              ? listening
                ? "Stop listening"
                : "Start talking"
              : "Speech recognition not supported"
          }
          disabled={!mounted || !supported}
        >
          <Mic size={24} />
        </button>
        <div className="rounded-full bg-white/5 p-3 shadow-lg shadow-black/50">
          <AudioVisualizer active={isLoading || listening || ttsActive} compact />
        </div>
      </div>

      <form
        onSubmit={handleSend}
        className="fixed inset-x-0 bottom-6 mx-auto flex w-full max-w-3xl items-center gap-3 px-6"
      >
        <input
          className="w-full rounded-full border border-white/20 bg-white/5 px-5 py-4 text-base text-white outline-none transition focus:border-white/50"
          placeholder="Type or dictate your question..."
          value={safeInput}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <button
          type="submit"
          className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition hover:-translate-y-0.5 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!safeInput.trim() || isLoading}
        >
          Send
        </button>
      </form>
    </div>
  );
}
