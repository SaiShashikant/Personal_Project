import { describe, expect, it } from 'vitest';
import { MemoryStore } from './rate-limit.js';
import { readSemanticCache, semanticCacheKey, writeSemanticCache } from './semantic-cache.js';

describe('semantic query cache', () => {
  it('serves a repeated question from the store without treating punctuation as a new query', async () => {
    const store = new MemoryStore();
    await writeSemanticCache(store, 'What is Kovaad?', { message: 'Focusing the kovaad architecture.' });
    const started = performance.now();
    const hit = await readSemanticCache<{ message: string }>(store, 'what is kovaad');
    const elapsed = performance.now() - started;
    expect(hit).toEqual({ message: 'Focusing the kovaad architecture.' });
    expect(elapsed).toBeLessThan(80);
    expect(semanticCacheKey('What is Kovaad?')).toBe(semanticCacheKey('what is kovaad'));
  });

  it('does not return an expired answer', async () => {
    const store = new MemoryStore();
    store.now = () => 1_000;
    await writeSemanticCache(store, 'checkpointing', { message: 'ack' }, 500);
    store.now = () => 1_600;
    expect(await readSemanticCache(store, 'checkpointing')).toBeNull();
  });
});
