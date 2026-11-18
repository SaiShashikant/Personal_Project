import { describe, expect, it } from 'vitest';
import { TurnTraceRecorder, childTraceparent, noteGeminiUsage, parseTraceparent } from './turn-trace.js';

describe('turn trace', () => {
  it('keeps an incoming W3C trace id and times each badge', () => {
    const incoming = `00-${'ab'.repeat(16)}-${'cd'.repeat(8)}-01`;
    const trace = TurnTraceRecorder.start(incoming);
    trace.mark('routing');
    trace.mark('completed');
    const summary = trace.summary();

    expect(parseTraceparent(incoming)?.traceId).toBe('ab'.repeat(16));
    expect(summary.traceId).toBe('ab'.repeat(16));
    expect(summary.traceparent).toMatch(new RegExp(`^00-${'ab'.repeat(16)}-[0-9a-f]{16}-01$`));
    expect(summary.traceparent).not.toBe(incoming);
    expect(summary.spans.map((span) => span.name)).toEqual(['routing', 'completed']);
    expect(summary.durationMs).toBeGreaterThanOrEqual(0);
    expect(summary.langfuseUrl).toBeNull();
  });

  it('prices token usage only when both rates are configured', () => {
    const trace = TurnTraceRecorder.start();
    trace.mark('synthesizing');
    trace.noteUsage(1000, 500);
    expect(trace.summary({}).spans[0]).toMatchObject({ inputTokens: 1000, outputTokens: 500, costUsd: null });
    expect(
      trace.summary({ GEMINI_INPUT_USD_PER_MILLION: '0.15', GEMINI_OUTPUT_USD_PER_MILLION: '0.60' }).spans[0]?.costUsd,
    ).toBeCloseTo(0.00045);
  });

  it('posts a Langfuse batch and ignores a failed publish', async () => {
    const trace = TurnTraceRecorder.start();
    trace.mark('routing');
    const requests: { url: string; authorization: string; types: string[] }[] = [];
    await trace.publish(
      {
        LANGFUSE_PUBLIC_KEY: 'pk',
        LANGFUSE_SECRET_KEY: 'sk',
        LANGFUSE_BASE_URL: 'https://us.cloud.langfuse.com',
        LANGFUSE_PROJECT_ID: 'proj',
      },
      async (url, init) => {
        const body = JSON.parse(String(init?.body)) as { batch: { type: string }[] };
        requests.push({
          url: String(url),
          authorization: String(init?.headers && !Array.isArray(init.headers) ? (init.headers as Record<string, string>).authorization : ''),
          types: body.batch.map((item) => item.type),
        });
        return new Response('{}', { status: 207 });
      },
    );
    expect(requests[0]?.url).toBe('https://us.cloud.langfuse.com/api/public/ingestion');
    expect(requests[0]?.authorization).toBe(`Basic ${Buffer.from('pk:sk').toString('base64')}`);
    expect(requests[0]?.types).toEqual(['trace-create', 'span-create']);
    expect(trace.summary({ LANGFUSE_BASE_URL: 'https://us.cloud.langfuse.com', LANGFUSE_PROJECT_ID: 'proj' }).langfuseUrl).toContain(
      '/project/proj/traces/',
    );

    await expect(
      trace.publish(
        { LANGFUSE_PUBLIC_KEY: 'pk', LANGFUSE_SECRET_KEY: 'sk', LANGFUSE_BASE_URL: 'https://us.cloud.langfuse.com' },
        async () => {
          throw new Error('offline');
        },
      ),
    ).resolves.toBeUndefined();
    expect(noteGeminiUsage).toBeTypeOf('function');
    expect(childTraceparent(`00-${'ab'.repeat(16)}-${'cd'.repeat(8)}-01`)).toMatch(/^00-abab/);
  });
});
