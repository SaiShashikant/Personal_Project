import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { goldenCases } from '../eval/golden-cases.js';
import { keywordRecall } from './recall.js';
import { loadRequirementsCorpus } from '../server.js';

describe('keyword recall', () => {
  it('keeps exact terms in the hybrid top 5 more often than dense-only', () => {
    const measured = keywordRecall(loadRequirementsCorpus(), goldenCases);
    assert.equal(measured.queries, 50);
    assert.ok(measured.recallAt5 >= 0.9, `hybrid Recall@5 ${measured.recallAt5}`);
    assert.ok(measured.denseOnlyRecallAt5 < measured.recallAt5);
  });
});
