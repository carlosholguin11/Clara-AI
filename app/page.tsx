"use client";

import { FormEvent, useEffect, useMemo, useState, useTransition } from "react";
import { generateStudyPlan, type StudyPlanOutput } from "../actions/generateStudyPlan";
import AudioVisualizer from "./components/AudioVisualizer";
import { ConversationFlowProvider, useConversationFlow } from "./hooks/useConversationFlow";
import { useRouter } from "next/navigation";

type ParentFormData = {
  guardianName: string;
  email: string;
  phone: string;
  notes: string;
};

type ParentFormProps = {
  studentName?: string;
  visible: boolean;
  data: ParentFormData;
  uploads: string[];
  onChange: (field: keyof ParentFormData, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onUpload: (fileName: string) => void;
  disabled?: boolean;
};

function ParentForm({
  studentName,
  visible,
  data,
  uploads,
  onChange,
  onSubmit,
  onUpload,
  disabled,
}: ParentFormProps) {
  const containerState = visible
    ? "pointer-events-auto opacity-100"
    : "pointer-events-none opacity-0";

  return (
    <div
      className={`absolute inset-0 z-50 flex items-center justify-center transition-all duration-700 ${containerState}`}
      aria-hidden={!visible}
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" />
      <div className="relative z-10 mx-6 w-full max-w-3xl rounded-3xl bg-white p-8 text-slate-900 shadow-2xl shadow-slate-900/40">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-slate-400">
            Parent intake
          </p>
          <h2 className="text-2xl font-semibold text-slate-900">A few details for Clara</h2>
          <p className="text-sm text-slate-600">
            {studentName
              ? `Thanks for helping ${studentName} get started.`
              : "Thanks for helping your learner get started."}{" "}
            These fields are placeholders; connect them to Supabase when ready.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 grid grid-cols-1 gap-4">
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Parent/Guardian name</span>
            <input
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 shadow-inner outline-none transition focus:border-slate-400"
              placeholder="Jane Doe"
              value={data.guardianName}
              onChange={(event) => onChange("guardianName", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Email</span>
            <input
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 shadow-inner outline-none transition focus:border-slate-400"
              placeholder="parent@email.com"
              type="email"
              value={data.email}
              onChange={(event) => onChange("email", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Phone</span>
            <input
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 shadow-inner outline-none transition focus:border-slate-400"
              placeholder="+1 222 333 4444"
              value={data.phone}
              onChange={(event) => onChange("phone", event.target.value)}
              disabled={disabled}
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Notes for Clara</span>
            <textarea
              className="min-h-[120px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 shadow-inner outline-none transition focus:border-slate-400"
              placeholder="Add constraints, learning preferences, or schedules."
              value={data.notes}
              onChange={(event) => onChange("notes", event.target.value)}
              disabled={disabled}
            />
          </label>

          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm font-semibold text-slate-800">Upload school materials (mocked)</p>
            <input
              type="file"
              className="text-sm text-slate-700"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  console.log(`File uploaded: ${file.name}`);
                  onUpload(file.name);
                }
              }}
              disabled={disabled}
            />
            {uploads.length > 0 && (
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-slate-700">Uploaded:</p>
                <ul className="mt-1 space-y-1">
                  {uploads.map((file) => (
                    <li key={file} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                      {file}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="mt-2 inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            disabled={disabled}
          >
            {disabled ? "Thinking..." : "Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}

function ThinkingView({ logs }: { logs: string[] }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/95 text-white">
      <div className="flex flex-col items-center gap-6 px-6 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
        <div className="w-full max-w-xl space-y-2 text-sm text-white/80">
          {logs.map((log, idx) => (
            <p key={`${log}-${idx}`} className="rounded-lg bg-white/5 px-3 py-2">
              {log}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function DashboardView({ plan }: { plan: StudyPlanOutput | null }) {
  if (!plan) return null;
  return (
    <div className="absolute inset-0 overflow-y-auto bg-black/95 px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-white/50">
            Study plan
          </p>
          <h2 className="text-2xl font-semibold text-white">Clara\'s recommendations</h2>
          <p className="text-white/80">{plan.summary}</p>
          {plan.local_context && (
            <p className="rounded-lg bg-white/5 px-4 py-3 text-sm text-white/80">
              {plan.local_context}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-white">Resources</h3>
          <div className="grid gap-3">
            {plan.resources.map((res) => (
              <div
                key={`${res.title}-${res.url}`}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">{res.title}</p>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.1em] text-white/70">
                    {res.type}
                  </span>
                </div>
                <p className="mt-1 text-xs text-white/70">{res.rationale}</p>
                <a
                  href={res.url}
                  target="_blank"
                  className="mt-2 inline-block text-sm font-semibold text-blue-200 underline"
                  rel="noreferrer"
                >
                  {res.url}
                </a>
              </div>
            ))}
            {plan.resources.length === 0 && (
              <p className="text-sm text-white/70">No resources returned. Try again soon.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OnboardingScreen() {
  const {
    assistantText,
    currentQuestion,
    error,
    hasStarted,
    parentFormReady,
    phase,
    responses,
    startConversation,
    streamingText,
    transcript,
    visualizerActive,
  } = useConversationFlow();

  const [parentPhase, setParentPhase] = useState<"form" | "thinking" | "dashboard">("form");
  const [formData, setFormData] = useState<ParentFormData>({
    guardianName: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [uploads, setUploads] = useState<string[]>([]);
  const [thinkingLogs, setThinkingLogs] = useState<string[]>([]);
  const [plan, setPlan] = useState<StudyPlanOutput | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const displayLine = useMemo(() => streamingText || assistantText, [assistantText, streamingText]);
  const listeningMessage =
    phase === "listening"
      ? transcript
        ? `Heard: "${transcript}"`
        : "Listening... a 3 second pause submits your answer."
      : "";

  useEffect(() => {
    if (parentFormReady) {
      setParentPhase((prev) => (prev === "dashboard" ? prev : "form"));
    }
  }, [parentFormReady]);

  const handleInputChange = (field: keyof ParentFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpload = (fileName: string) => {
    setUploads((prev) => Array.from(new Set([...prev, fileName])));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setParentPhase("thinking");
    setThinkingLogs([
      "Analizando el perfil del estudiante...",
      "Buscando curriculum y recursos relevantes...",
      "Componiendo plan personalizado...",
    ]);

    startTransition(async () => {
      const result = await generateStudyPlan({
        student: {
          name: responses.name,
          age: responses.age,
          location: responses.location,
          degree: responses.degree,
          branch: responses.branch,
          subjects: responses.subjects,
        },
        parentFeedback: formData,
        uploads,
      });

      setPlan(result);
      setParentPhase("dashboard");
      try {
        localStorage.setItem("studentContext", JSON.stringify(result));
      } catch (err) {
        console.error("Failed to persist studentContext", err);
      }
      router.push("/session");
    });
  };

  const showParentUI = parentFormReady && parentPhase === "form";

  return (
    <div className="relative min-h-screen overflow-hidden bg-black text-white">
      <div
        className={`absolute inset-0 grid place-items-center transition-all duration-700 ${
          hasStarted ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button
          className="rounded-full border border-white/30 px-12 py-4 text-lg font-semibold tracking-[0.42em] text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-black"
          onClick={startConversation}
        >
          START
        </button>
        {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      </div>

      {!parentFormReady && (
        <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-6 text-center transition-opacity duration-700">
          {hasStarted && <AudioVisualizer active={visualizerActive || phase === "speaking"} />}
          <div className={`space-y-3 ${hasStarted ? "" : "mt-28"}`}>
            <p className="min-h-[3rem] max-w-3xl text-lg text-white/80">
              {displayLine || "Tap start to begin your onboarding."}
            </p>
            {listeningMessage && <p className="text-sm text-white/60">{listeningMessage}</p>}
            {currentQuestion && phase === "listening" && (
              <p className="text-xs uppercase tracking-[0.28em] text-white/40">
                {currentQuestion.label}
              </p>
            )}
          </div>
        </div>
      )}

      <ParentForm
        studentName={responses.name}
        visible={showParentUI}
        data={formData}
        uploads={uploads}
        onChange={handleInputChange}
        onSubmit={handleSubmit}
        onUpload={handleUpload}
        disabled={isPending || parentPhase !== "form"}
      />

      {parentPhase === "thinking" && parentFormReady && <ThinkingView logs={thinkingLogs} />}
      {parentPhase === "dashboard" && parentFormReady && <DashboardView plan={plan} />}
    </div>
  );
}

export default function Home() {
  return (
    <ConversationFlowProvider>
      <OnboardingScreen />
    </ConversationFlowProvider>
  );
}
