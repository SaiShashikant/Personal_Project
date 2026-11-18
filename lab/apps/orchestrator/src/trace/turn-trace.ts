import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';
import type { TurnSpan, TurnTrace as TurnTraceSummary } from '@sai/shared-types';

const TRACEPARENT = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const active = new AsyncLocalStorage<TurnTraceRecorder>();

export class TurnTraceRecorder {
  readonly traceId: string;
  readonly traceparent: string;
  private readonly startedAt = Date.now();
  private lastMark = this.startedAt;
  private readonly spans: TurnSpan[] = [];
  private usage: { inputTokens: number; outputTokens: number } | null = null;

  private constructor(traceId: string, traceparent: string) {
    this.traceId = traceId;
    this.traceparent = traceparent;
  }

  static start(incoming?: string): TurnTraceRecorder {
    const parsed = parseTraceparent(incoming);
    const traceId = parsed?.traceId ?? randomBytes(16).toString('hex');
    const spanId = randomBytes(8).toString('hex');
    return new TurnTraceRecorder(traceId, `00-${traceId}-${spanId}-01`);
  }

  mark(name: string): void {
    const now = Date.now();
    this.spans.push({
      name,
      durationMs: Math.max(0, now - this.lastMark),
      inputTokens: null,
      outputTokens: null,
      costUsd: null,
    });
    this.lastMark = now;
  }

  noteUsage(inputTokens: number, outputTokens: number): void {
    this.usage = { inputTokens, outputTokens };
  }

  summary(env: NodeJS.ProcessEnv = process.env): TurnTraceSummary {
    const spans = this.spans.map((span) => ({ ...span }));
    const last = spans.at(-1);
    if (last && this.usage) {
      last.inputTokens = this.usage.inputTokens;
      last.outputTokens = this.usage.outputTokens;
      last.costUsd = costUsd(env, this.usage.inputTokens, this.usage.outputTokens);
    }
    return {
      traceId: this.traceId,
      traceparent: this.traceparent,
      durationMs: spans.reduce((sum, span) => sum + span.durationMs, 0),
      spans,
      langfuseUrl: langfuseUrl(env, this.traceId),
    };
  }

  async publish(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): Promise<void> {
    const publicKey = env.LANGFUSE_PUBLIC_KEY;
    const secretKey = env.LANGFUSE_SECRET_KEY;
    const base = (env.LANGFUSE_BASE_URL || env.LANGFUSE_BASEURL || '').replace(/\/$/, '');
    if (!publicKey || !secretKey || !base) {
      return;
    }
    const summary = this.summary(env);
    const now = new Date().toISOString();
    const batch = [
      {
        id: randomBytes(16).toString('hex'),
        type: 'trace-create',
        timestamp: now,
        body: { id: summary.traceId, timestamp: now, name: 'graph.turn' },
      },
      ...summary.spans.map((span, index) => ({
        id: randomBytes(16).toString('hex'),
        type: 'span-create',
        timestamp: now,
        body: {
          id: `${summary.traceId.slice(0, 16)}${index.toString(16).padStart(4, '0')}`.slice(0, 16),
          traceId: summary.traceId,
          name: span.name,
          startTime: now,
          endTime: now,
          metadata: {
            durationMs: span.durationMs,
            inputTokens: span.inputTokens,
            outputTokens: span.outputTokens,
            costUsd: span.costUsd,
          },
        },
      })),
    ];
    try {
      await fetchImpl(`${base}/api/public/ingestion`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Basic ${Buffer.from(`${publicKey}:${secretKey}`).toString('base64')}`,
        },
        body: JSON.stringify({ batch }),
      });
    } catch {
      return;
    }
  }
}

export function noteGeminiUsage(inputTokens: number, outputTokens: number): void {
  active.getStore()?.noteUsage(inputTokens, outputTokens);
}

export function bindTrace<T>(trace: TurnTraceRecorder, run: () => Promise<T>): Promise<T> {
  return active.run(trace, run);
}

export function parseTraceparent(header: string | undefined): { traceId: string; spanId: string } | null {
  const match = header?.trim().match(TRACEPARENT);
  if (!match?.[1] || !match[2]) {
    return null;
  }
  return { traceId: match[1].toLowerCase(), spanId: match[2].toLowerCase() };
}

export function childTraceparent(header: string | undefined): string | null {
  const parsed = parseTraceparent(header);
  if (!parsed) {
    return null;
  }
  return `00-${parsed.traceId}-${randomBytes(8).toString('hex')}-01`;
}

function costUsd(env: NodeJS.ProcessEnv, inputTokens: number, outputTokens: number): number | null {
  const inputRate = Number(env.GEMINI_INPUT_USD_PER_MILLION);
  const outputRate = Number(env.GEMINI_OUTPUT_USD_PER_MILLION);
  if (!Number.isFinite(inputRate) || !Number.isFinite(outputRate) || inputRate < 0 || outputRate < 0) {
    return null;
  }
  if (!env.GEMINI_INPUT_USD_PER_MILLION || !env.GEMINI_OUTPUT_USD_PER_MILLION) {
    return null;
  }
  return (inputTokens / 1_000_000) * inputRate + (outputTokens / 1_000_000) * outputRate;
}

function langfuseUrl(env: NodeJS.ProcessEnv, traceId: string): string | null {
  const base = (env.LANGFUSE_BASE_URL || env.LANGFUSE_BASEURL || '').replace(/\/$/, '');
  const projectId = env.LANGFUSE_PROJECT_ID;
  if (!base || !projectId) {
    return null;
  }
  return `${base}/project/${projectId}/traces/${traceId}`;
}
