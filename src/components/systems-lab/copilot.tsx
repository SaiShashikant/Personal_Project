"use client";

import type { AgentNodeBadge, CopilotStateStreamEvent, RetrievalPassage, TurnTrace } from "./types";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CursorDrawer } from "./cursor-drawer";

const SceneViewport = dynamic(() => import("./scene-viewport").then((mod) => mod.SceneViewport), {
  ssr: false,
});

interface TranscriptMessage {
  role: "user" | "assistant";
  content: string;
}

const orchestratorUrl = process.env.NEXT_PUBLIC_ORCHESTRATOR_URL ?? "https://orchestrator-vbcesiihva-el.a.run.app";

const PROMPTS = [
  "Show the Kovaad architecture",
  "How does Ask me answer?",
  "Show the SEG-PACE architecture",
  "What are the skills",
  "What is the experience",
  "Book an intro call",
];

const PIPELINE: AgentNodeBadge[] = ["routing", "retrieving", "reranking", "synthesizing", "completed"];

const BADGE_LABEL: Record<AgentNodeBadge, string> = {
  idle: "Idle",
  routing: "Routing",
  retrieving: "Retrieving",
  reranking: "Reranking",
  synthesizing: "Synthesizing",
  interrupted: "Interrupted",
  completed: "Completed",
};

export function cleanMessageContent(content: string): string {
  return content
    .replace(/\s*\[[^\]]+#[^\]]*\]/g, "")
    .replace(/\s*\[(sai-resume|project-requirements|architecture-[a-z-]+|whiteboard-[a-z-]+)[^\]]*\]/gi, "")
    .trim();
}

export function Copilot() {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [badges, setBadges] = useState<AgentNodeBadge[]>([]);
  const [sceneTarget, setSceneTarget] = useState<string | null>(null);
  const [pendingBooking, setPendingBooking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [trace, setTrace] = useState<TurnTrace | null>(null);
  const [passages, setPassages] = useState<RetrievalPassage[]>([]);
  const [reranker, setReranker] = useState<string | null>(null);
  const [panel, setPanel] = useState<"scene" | "chat">("scene");
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript) {
      return;
    }
    transcript.scrollTop = transcript.scrollHeight;
  }, [messages, pendingBooking, error, trace, passages]);

  async function send(body: { content: string } | { resume: boolean }) {
    const threadId = currentThreadId();
    setBusy(true);
    setError(null);
    setBadges([]);
    setTrace(null);
    setPassages([]);
    setReranker(null);
    if ("content" in body) {
      setPanel("chat");
      setMessages((current) => [...current, { role: "user", content: body.content }]);
      setPendingBooking(null);
    }
    try {
      const response = await fetch(`${orchestratorUrl}/graph/threads/${threadId}/stream`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok || !response.body) {
        const failure = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(failure?.message ?? `Request failed (${response.status})`);
      }
      await readEvents(response.body, (event) => {
        setBadges((current) => [...current, event.badge]);
        if (event.sceneAction) {
          setSceneTarget(event.sceneAction.targetNodeId);
        }
        if (event.badge === "interrupted") {
          setPendingBooking(event.message ?? "Intro call");
        }
        if (event.passages) {
          setPassages(event.passages);
          setReranker(event.reranker ?? null);
        }
        if (event.trace) {
          setTrace(event.trace);
        }
        if (event.badge === "completed") {
          setPendingBooking(null);
          if (event.message) {
            const message = cleanMessageContent(event.message);
            setMessages((current) => [...current, { role: "assistant", content: message }]);
          }
        }
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The stream failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-black-100 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid-white/[0.03] [mask-image:radial-gradient(ellipse_at_center,transparent_15%,black)]" />
      <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-1 flex-col pt-16 sm:pt-32">
      <header className="flex shrink-0 items-center justify-between gap-3 px-3 pb-2 sm:px-4 sm:pb-3 md:px-6">
        <div className="min-w-0">
          <p className="truncate text-[11px] uppercase tracking-[0.18em] text-blue-100">Ask me</p>
          <p className="hidden truncate text-sm text-white-200 sm:block">Ask about Kovaad, SEG-PACE, and this work</p>
        </div>
        <CursorDrawer />
      </header>
      <div className="grid grid-cols-2 gap-1 px-3 pb-2 lg:hidden">
        {(["scene", "chat"] as const).map((choice) => (
          <button
            key={choice}
            type="button"
            className={
              panel === choice
                ? "rounded-full bg-purple py-1.5 text-sm font-medium text-black-100"
                : "rounded-full border border-white/15 py-1.5 text-sm text-white-200"
            }
            onClick={() => setPanel(choice)}
          >
            {choice === "scene" ? "Scene" : "Ask me"}
          </button>
        ))}
      </div>
      <div className="grid min-h-0 w-full min-w-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(32rem,1fr)]">
        <section className={`${panel === "scene" ? "flex min-h-0 flex-1 overflow-y-auto" : "hidden"} w-full min-w-0 flex-col gap-3 border-b border-white/[0.1] p-3 lg:flex lg:h-full lg:min-h-0 lg:overflow-hidden lg:border-r lg:border-b-0 lg:p-5`}>
          <SceneViewport
            target={sceneTarget}
            onSelectNode={(nodeId) => {
              setSceneTarget(nodeId || null);
              if (nodeId && !busy) {
                const prompt =
                  nodeId === "kovaad"
                    ? "Show the Kovaad architecture"
                    : nodeId === "seg-pace"
                      ? "Show the SEG-PACE architecture"
                      : "How does Ask me answer?";
                void send({ content: prompt });
              }
            }}
            onAskCopilot={(prompt) => {
              if (!busy) {
                void send({ content: prompt });
              }
            }}
          />
        </section>

        <section className={`${panel === "chat" ? "flex min-h-0 flex-1" : "hidden"} h-full w-full min-w-0 flex-col overflow-hidden lg:flex`}>
          <header className="shrink-0 border-b border-white/[0.1] px-4 py-3">
            <p className="text-sm font-medium text-white">Ask me</p>
            <div className="mt-2 flex min-h-7 flex-wrap gap-1.5" aria-live="polite">
              {badges.length === 0 ? (
                <span className="text-xs text-white-200">Idle</span>
              ) : badges.includes("interrupted") ? (
                <span className="rounded-full bg-amber-300 px-2.5 py-1 text-xs font-medium text-stone-950">Interrupted</span>
              ) : (
                PIPELINE.map((step) => {
                  const reached = badges.includes(step);
                  const current = badges.at(-1) === step;
                  return (
                    <span
                      key={step}
                      className={
                        current
                          ? "shrink-0 rounded-full bg-purple px-2.5 py-1 text-[11px] font-medium text-black-100"
                          : reached
                            ? "shrink-0 rounded-full bg-purple/20 px-2.5 py-1 text-[11px] text-purple"
                            : "shrink-0 rounded-full px-2.5 py-1 text-[11px] text-white-200/50"
                      }
                    >
                      {BADGE_LABEL[step]}
                    </span>
                  );
                })
              )}
            </div>
          </header>

          <div ref={transcriptRef} className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-4 sm:px-4">
            {messages.length === 0 ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-white-200">Show an architecture, ask about the work, or book an intro call.</p>
                <div className="flex flex-wrap gap-2">
                  {PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={busy}
                      className="rounded-full border border-white/[0.2] px-3 py-1.5 text-left text-xs text-white-100 hover:border-purple disabled:opacity-50"
                      onClick={() => void send({ content: prompt })}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            {messages.map((message, index) => (
              <p
                key={`${message.role}-${index}`}
                className={
                  message.role === "user"
                    ? "max-w-[85%] self-end rounded-2xl bg-purple px-3 py-2 text-sm text-black-100"
                    : "max-w-[85%] self-start rounded-2xl border border-white/[0.1] bg-black-200 px-3 py-2 text-sm leading-relaxed text-white"
                }
              >
                {cleanMessageContent(message.content)}
              </p>
            ))}
            {pendingBooking ? (
              <div className="rounded-2xl border border-amber-300/40 bg-amber-300/10 p-3 text-sm">
                <p>Book this intro call?</p>
                <p className="mt-1 text-stone-300">{pendingBooking}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    className="rounded-full bg-purple px-3 py-1.5 text-xs font-medium text-black-100 disabled:opacity-50"
                    disabled={busy}
                    onClick={() => void send({ resume: true })}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-white/20 px-3 py-1.5 text-xs disabled:opacity-50"
                    disabled={busy}
                    onClick={() => void send({ resume: false })}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ) : null}
            {trace || passages.length > 0 ? (
              <TracePanel trace={trace} passages={passages} reranker={reranker} />
            ) : null}
            {error ? <p className="text-sm text-red-300">{error}</p> : null}
          </div>

          <form
            className="flex shrink-0 gap-2 border-t border-white/[0.1] bg-black-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(event) => {
              event.preventDefault();
              const content = draft.trim();
              if (!content || busy) {
                return;
              }
              setDraft("");
              void send({ content });
            }}
          >
            <label className="sr-only" htmlFor="copilot-message">
              Message
            </label>
            <input
              id="copilot-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask, show a scene, or book an intro call"
              className="min-w-0 flex-1 rounded-full border border-white/[0.2] bg-black-100 px-4 py-2 text-base text-white outline-none placeholder:text-white-200 focus:border-purple sm:text-sm"
            />
            <button
              type="submit"
              disabled={busy || draft.trim().length === 0}
              className="rounded-full bg-purple px-4 py-2 text-sm font-medium text-black-100 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </section>
      </div>
      </div>
    </main>
  );
}

const INR_PER_USD = 83;

const FLAME_COLOR: Record<string, string> = {
  routing: "bg-sky-400",
  retrieving: "bg-cyan-300",
  reranking: "bg-amber-300",
  synthesizing: "bg-violet-300",
  interrupted: "bg-amber-500",
  completed: "bg-emerald-300",
};

function TracePanel({
  trace,
  passages,
  reranker,
}: {
  trace: TurnTrace | null;
  passages: RetrievalPassage[];
  reranker: string | null;
}) {
  const tokens = (trace?.spans ?? []).reduce(
    (sum, span) => sum + (span.inputTokens ?? 0) + (span.outputTokens ?? 0),
    0,
  );
  const cost = (trace?.spans ?? []).reduce((sum, span) => sum + (span.costUsd ?? 0), 0);
  return (
    <details className="rounded-2xl border border-white/10 bg-white/5 p-3 text-sm">
      <summary className="cursor-pointer font-medium">Inspect agent trace</summary>
      {trace ? (
        <>
          <p className="mt-2 text-xs text-zinc-400">
            {trace.traceId === "cached-replay" ? "Cached replay" : `${trace.durationMs} ms`} · {trace.traceId}
            {tokens > 0 ? ` · ${tokens} tokens` : ""}
            {cost > 0 ? ` · $${cost.toFixed(6)} · ₹${(cost * INR_PER_USD).toFixed(2)}` : ""}
          </p>
          <Flamegraph spans={trace.spans} />
        </>
      ) : null}
      {passages.length > 0 ? (
        <div className="mt-3">
          <p className="text-xs text-zinc-400">{reranker ? `Reranker ${reranker}` : "Retrieved passages"}</p>
          <ul className="mt-2 space-y-2">
            {passages.map((passage) => (
              <li key={passage.citation} className="text-xs text-zinc-300">
                <span className="font-medium text-zinc-100">{passage.score.toFixed(3)}</span>
                <span className="mt-1 block text-zinc-500">{passage.citation}</span>
                <span className="mt-1 block">{passage.text.slice(0, 180)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {trace?.langfuseUrl ? (
        <a className="mt-2 inline-block text-xs underline" href={trace.langfuseUrl}>
          Open Langfuse trace
        </a>
      ) : null}
    </details>
  );
}

function Flamegraph({ spans }: { spans: TurnTrace["spans"] }) {
  if (spans.length === 0) {
    return null;
  }
  return (
    <div className="mt-3" data-flamegraph="true">
      <div className="flex h-8 overflow-hidden rounded-md bg-white/5">
        {spans.map((span, index) => (
          <div
            key={`${span.name}-${index}`}
            data-flame-span={span.name}
            title={`${span.name} ${span.durationMs} ms`}
            className={`min-w-2 ${FLAME_COLOR[span.name] ?? "bg-zinc-400"}`}
            style={{ flexGrow: Math.max(span.durationMs, 1) }}
          />
        ))}
      </div>
      <ul className="mt-2 space-y-1 text-xs text-zinc-300">
        {spans.map((span, index) => (
          <li key={`${span.name}-${index}`} className="flex justify-between gap-3">
            <span>{span.name}</span>
            <span>
              {span.durationMs} ms
              {span.inputTokens != null ? ` · ${span.inputTokens + (span.outputTokens ?? 0)} tokens` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function currentThreadId(): string {
  const stored = sessionStorage.getItem("copilot-thread");
  if (stored) {
    return stored;
  }
  const created = crypto.randomUUID();
  sessionStorage.setItem("copilot-thread", created);
  return created;
}

async function readEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: CopilotStateStreamEvent) => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const lines = block.split("\n");
      const dataLine = lines.find((line) => line.startsWith("data: "));
      if (!dataLine) {
        continue;
      }
      const payload = JSON.parse(dataLine.slice("data: ".length)) as
        | CopilotStateStreamEvent
        | { message?: string };
      if (lines.some((line) => line.startsWith("event: error"))) {
        throw new Error("message" in payload && payload.message ? payload.message : "The stream failed");
      }
      onEvent(payload as CopilotStateStreamEvent);
    }
  }
}
