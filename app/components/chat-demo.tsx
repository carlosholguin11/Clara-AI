"use client";

import { FormEvent, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

const starterMessages: Message[] = [
  {
    role: "assistant",
    content:
      "I’m Cogni, your study copilot. Ask me to build a custom plan, quiz you, or explain a tricky concept.",
  },
];

export default function ChatDemo() {
  const [messages, setMessages] = useState<Message[]>(starterMessages);
  const [input, setInput] = useState("How should I study limits this week?");
  const [status, setStatus] = useState<"idle" | "thinking" | "error">("idle");

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim()) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: input }];
    setMessages(nextMessages);
    setStatus("thinking");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: input }),
      });

      if (!res.ok) {
        const reason = await res.text();
        throw new Error(reason || "Request failed");
      }

      const assistantReply = await res.text();
      setMessages([...nextMessages, { role: "assistant", content: assistantReply }]);
      setInput("");
      setStatus("idle");
    } catch (error) {
      console.error(error);
      setStatus("error");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
            AI preview
          </p>
          <p className="text-sm text-slate-500">
            Uses `/api/chat` powered by Vercel AI SDK + OpenAI
          </p>
        </div>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
          Live
        </span>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex gap-2 rounded-xl px-3 py-2 text-sm leading-relaxed ${
              message.role === "assistant"
                ? "bg-white text-slate-800 shadow-sm"
                : "ml-auto max-w-[80%] bg-blue-600 text-white"
            }`}
          >
            <span className="font-semibold">
              {message.role === "assistant" ? "Cogni" : "You"}:
            </span>
            <span className="whitespace-pre-wrap">{message.content}</span>
          </div>
        ))}
        {status === "thinking" && (
          <p className="text-xs text-slate-500">Cogni is drafting a response…</p>
        )}
        {status === "error" && (
          <p className="text-xs text-red-600">
            Unable to reach the AI route. Add your API keys and try again.
          </p>
        )}
      </div>

      <form onSubmit={send} className="flex gap-2">
        <input
          className="h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-inner outline-none transition focus:border-blue-400"
          placeholder="Ask CogniTutor anything…"
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
        <button
          type="submit"
          className="h-11 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          disabled={status === "thinking"}
        >
          {status === "thinking" ? "Thinking…" : "Send"}
        </button>
      </form>

      <p className="text-[11px] text-slate-500">
        Tip: Set `OPENAI_API_KEY` in .env.local to activate the API route. Swap models in
        `app/api/chat/route.ts`.
      </p>
    </div>
  );
}
