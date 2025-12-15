"use client";

import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export type WhiteboardWidget = {
  type: "concept" | "math" | "resource";
  title: string;
  content: string;
};

type WhiteboardProps = {
  widgets: WhiteboardWidget[];
};

function ConceptCard({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-white/60">Concept</p>
      <h3 className="mt-1 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-white/80">{content}</p>
    </div>
  );
}

function MathBoard({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-2xl border border-blue-200/20 bg-blue-200/5 p-4">
      <p className="text-xs uppercase tracking-[0.24em] text-blue-100/80">Math</p>
      <h3 className="mt-1 text-lg font-semibold text-white">{title}</h3>
      <div className="prose prose-invert mt-3 max-w-none text-lg">
        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}

function ResourceLink({ title, content }: { title: string; content: string }) {
  return (
    <a
      href={content}
      target="_blank"
      rel="noreferrer"
      className="block rounded-2xl border border-emerald-200/20 bg-emerald-200/5 p-4 transition hover:-translate-y-1 hover:border-emerald-200/50 hover:bg-emerald-200/10"
    >
      <p className="text-xs uppercase tracking-[0.24em] text-emerald-100/80">Resource</p>
      <h3 className="mt-1 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-emerald-50/80">Open in a new tab</p>
    </a>
  );
}

export default function Whiteboard({ widgets }: WhiteboardProps) {
  if (!widgets.length) {
    return (
      <div className="grid h-full place-items-center rounded-3xl border border-white/10 bg-white/5 text-center text-white/60">
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.32em] text-white/50">
            Whiteboard
          </p>
          <p className="text-base text-white/70">
            Clara will pin formulas, concepts, and resources here as you chat.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto rounded-3xl border border-white/10 bg-white/5 p-4">
      {widgets.map((widget, index) => {
        if (widget.type === "concept") {
          return <ConceptCard key={`${widget.title}-${index}`} title={widget.title} content={widget.content} />;
        }
        if (widget.type === "math") {
          return <MathBoard key={`${widget.title}-${index}`} title={widget.title} content={widget.content} />;
        }
        return <ResourceLink key={`${widget.title}-${index}`} title={widget.title} content={widget.content} />;
      })}
    </div>
  );
}
