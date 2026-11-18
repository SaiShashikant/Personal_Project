import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { goldenCases } from './golden-cases.js';
import { datasetFactsAreGrounded, passesGate, scoreCase } from './score.js';
import { searchRequirements } from '../server.js';

describe('golden evaluation gate', () => {
  it('contains 50 grounded cases and clears the faithfulness gate', async () => {
    assert.equal(goldenCases.length, 50);
    assert.deepEqual(datasetFactsAreGrounded(), []);
    const saved = {
      host: process.env.PINECONE_INDEX_HOST,
      key: process.env.PINECONE_API_KEY,
      gemini: process.env.GEMINI_API_KEY,
    };
    delete process.env.PINECONE_INDEX_HOST;
    delete process.env.PINECONE_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const scores = [];
      for (const testCase of goldenCases) {
        const result = await searchRequirements(testCase.query);
        scores.push(scoreCase(result.passages, testCase));
      }
      const faithfulness = scores.reduce((sum, score) => sum + score.faithfulness, 0) / scores.length;
      const relevance = scores.reduce((sum, score) => sum + score.relevance, 0) / scores.length;
      const missed = scores.filter((score) => score.faithfulness < 1).map((score) => score.id);
      assert.deepEqual(missed, []);
      assert.equal(passesGate({ faithfulness, relevance }), true);
    } finally {
      restore('PINECONE_INDEX_HOST', saved.host);
      restore('PINECONE_API_KEY', saved.key);
      restore('GEMINI_API_KEY', saved.gemini);
    }
  });
});

function restore(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}
