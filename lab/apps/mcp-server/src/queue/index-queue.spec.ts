import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { memoryIndexQueue } from './index-queue.js';

describe('document index queue', () => {
  it('hands the requirements document to the indexer', async () => {
    const seen: string[] = [];
    const queue = memoryIndexQueue(async (job) => {
      seen.push(job.documentId);
    });
    await queue.enqueue({ documentId: 'project-requirements' });
    assert.deepEqual(seen, ['project-requirements']);
  });
});