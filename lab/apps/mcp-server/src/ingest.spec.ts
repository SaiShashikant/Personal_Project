import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ingestMarkdown } from './ingest.js';
import type { PineconeRecord } from './retrieval/pinecone.js';

describe('markdown ingestion', () => {
  it('embeds each chunk and upserts a 768-dimensional hybrid record', async () => {
    const stored: PineconeRecord[] = [];
    const count = await ingestMarkdown(
      'project-requirements',
      '# Gate\n\nThe booking tool calls interrupt before it books.\n',
      async () => Array.from({ length: 768 }, () => 0.1),
      async (records) => {
        stored.push(...records);
      },
    );

    assert.equal(count, stored.length);
    assert.ok(count > 0);
    assert.equal(stored[0]?.values.length, 768);
    assert.equal(stored[0]?.metadata.citation.startsWith('project-requirements#'), true);
    assert.ok((stored[0]?.sparseValues.indices.length ?? 0) > 0);
  });
});