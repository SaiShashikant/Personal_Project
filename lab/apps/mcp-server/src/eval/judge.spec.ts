import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { judgeFaithfulness } from './judge.js';

describe('LLM faithfulness judge', () => {
  it('reads faithfulness and relevance from the model JSON', async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"faithfulness":1,"relevance":1}' }] } }],
        }),
        { status: 200 },
      );
    const score = await judgeFaithfulness(
      { query: 'PostgresSaver', fact: 'PostgresSaver', passages: ['PostgresSaver checkpoints the thread.'] },
      { apiKey: 'test-key', fetchImpl },
    );
    assert.deepEqual(score, { faithfulness: 1, relevance: 1 });
  });
});
