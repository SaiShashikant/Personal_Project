import { describe, expect, it } from 'vitest';
import { MemoryStore, RATE_LIMIT, RATE_WINDOW_MS, consumeRateLimit, takeToken } from './rate-limit.js';

describe('hourly token bucket', () => {
  it('allows 15 requests for one IP and rejects the next one', async () => {
    const store = new MemoryStore();
    const now = 1_700_000_000_000;
    const decisions = [];
    for (let attempt = 0; attempt < RATE_LIMIT + 1; attempt += 1) {
      decisions.push(await consumeRateLimit(store, '203.0.113.8', now));
    }
    expect(decisions.slice(0, RATE_LIMIT).every((decision) => decision.allowed)).toBe(true);
    expect(decisions.at(-1)).toMatchObject({ allowed: false, remaining: 0 });
  });

  it('keeps a separate bucket per IP', async () => {
    const store = new MemoryStore();
    const now = 1_700_000_000_000;
    for (let attempt = 0; attempt < RATE_LIMIT; attempt += 1) {
      await consumeRateLimit(store, '203.0.113.8', now);
    }
    const other = await consumeRateLimit(store, '203.0.113.9', now);
    expect(other.allowed).toBe(true);
  });

  it('refills one token after a twelfth of the hour', () => {
    const emptied = takeToken({ tokens: 0, updatedAt: 0 }, RATE_WINDOW_MS / RATE_LIMIT);
    expect(emptied.allowed).toBe(true);
    expect(emptied.next.tokens).toBe(0);
  });
});
