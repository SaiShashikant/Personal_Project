import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chunkMarkdown } from './chunk.js';
import { fuseHybridScores, isBiographyQuery, searchLocalCorpus } from './hybrid.js';
import { searchRequirements } from '../server.js';
import { asksForTenure, experienceTenure } from './tenure.js';
import { buildUpsertRecords, queryPineconeHybrid } from './pinecone.js';
import { lexicalRerank } from './rerank.js';

const document = `# Architecture

The platform stores checkpoints in Postgres. A restart restores the thread.

\`\`\`ts
const value = "do not split this fence. still inside";
\`\`\`

| Code | Meaning |
| --- | --- |
| SEG-PACE | platform |

## Notes

The hybrid score uses alpha = 0.5 for NFR-3.2. Uptime stays at 99.9% for the demo.

${'Alpha holds the checkpoint state. '.repeat(40)}
`;

describe('structure-aware retrieval', () => {
  it('keeps fences, tables, and sentence boundaries intact', () => {
    const chunks = chunkMarkdown('project-requirements', document);
    const fence = chunks.find((chunk) => chunk.text.includes('still inside'));
    const table = chunks.find((chunk) => chunk.text.includes('SEG-PACE'));
    assert.ok(fence);
    assert.match(fence.text, /```ts[\s\S]*still inside[\s\S]*```/);
    assert.equal(fence.anchor.length > 0, true);
    assert.ok(table);
    assert.match(table.text, /\| SEG-PACE \| platform \|/);

    const pieces = chunks.filter((chunk) => chunk.text.includes('Alpha holds'));
    assert.ok(pieces.length > 1);
    for (const piece of pieces) {
      assert.match(piece.text, /Alpha holds the checkpoint state\./);
      assert.equal(piece.text.includes('checkpoint sta.'), false);
    }
    assert.equal(
      pieces.map((piece) => piece.citation).every((citation) => citation.startsWith('project-requirements#')),
      true,
    );
    const dotted = chunks.map((chunk) => chunk.text).join('\n');
    assert.equal(dotted.includes('alpha = 0.5'), true);
    assert.equal(dotted.includes('NFR-3.2'), true);
    assert.equal(dotted.includes('99.9%'), true);
  });

  it('interpolates dense and sparse scores at alpha 0.5 and reranks to five', () => {
    const fused = fuseHybridScores(
      [
        { id: 'dense-only', score: 2 },
        { id: 'both', score: 2 },
      ],
      [
        { id: 'sparse-only', score: 4 },
        { id: 'both', score: 4 },
      ],
      0.5,
    );
    assert.equal(fused[0]?.id, 'both');
    assert.equal(fused[0]?.score, 1);
    assert.deepEqual(
      fused.slice(1).map((hit) => hit.id).sort(),
      ['dense-only', 'sparse-only'],
    );

    const reranked = lexicalRerank(
      'SEG-PACE',
      Array.from({ length: 6 }, (_, index) => ({
        id: `p${index}`,
        text: index === 3 ? 'SEG-PACE runs on Cloud Run' : `unrelated passage ${index}`,
        citation: `doc#p${index}`,
        score: 1,
      })),
      5,
    );
    assert.equal(reranked.length, 5);
    assert.equal(reranked[0]?.id, 'p3');
  });

  it('finds an exact keyword the dense vector misses', async () => {
    const hits = await searchLocalCorpus('SEG-PACE', [
      { citation: 'docs#exact', heading: 'Exact', text: 'SEG-PACE stores the SN770 benchmark.' },
      { citation: 'docs#other', heading: 'Other', text: 'A general note about architecture diagrams.' },
    ], {
      embed: async (text) => (text.includes('general') || text === 'SEG-PACE' ? [0, 1] : [1, 0]),
    });
    assert.equal(hits[0]?.citation, 'docs#exact');
    assert.match(hits[0]?.text ?? '', /SEG-PACE/);
  });

  it('queries dense and sparse Pinecone lists separately and builds upsert records', async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const hits = await queryPineconeHybrid(
      {
        host: 'https://portfolio-hybrid.svc',
        apiKey: 'test-key',
        dense: [0.2, 0.4],
        sparse: { indices: [3, 9], values: [0.5, 1] },
      },
      async (url, init) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        calls.push({ url: String(url), body });
        const sparse = 'sparseVector' in body;
        return new Response(
          JSON.stringify({
            matches: sparse
              ? [{ id: 'sparse-hit', score: 0.4, metadata: { text: 'sparse', citation: 'docs#sparse' } }]
              : [{ id: 'dense-hit', score: 0.8, metadata: { text: 'dense', citation: 'docs#dense' } }],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      },
    );

    assert.deepEqual(
      calls.map((call) => call.url),
      ['https://portfolio-hybrid.svc/query', 'https://portfolio-hybrid.svc/query'],
    );
    assert.equal(calls[0]?.body.topK, 25);
    assert.deepEqual(calls[0]?.body.vector, [0.2, 0.4]);
    assert.equal('sparseVector' in (calls[0]?.body ?? {}), false);
    assert.deepEqual(calls[1]?.body.sparseVector, { indices: [3, 9], values: [0.5, 1] });
    assert.deepEqual(calls[1]?.body.vector, [1e-6, 0]);
    assert.deepEqual(hits.map((hit) => hit.citation).sort(), ['docs#dense', 'docs#sparse']);

    const records = buildUpsertRecords([
      {
        citation: 'project-requirements#module-2',
        heading: 'Module 2',
        text: 'Mcp-Method routes the call.',
        dense: Array.from({ length: 768 }, () => 0),
        sparse: { indices: [9, 3, 3], values: [0.2, 0.4, 0.1] },
      },
    ]);
    assert.equal(records[0]?.values.length, 768);
    assert.deepEqual(records[0]?.sparseValues.indices, [3, 9]);
    assert.equal(records[0]?.metadata.citation, 'project-requirements#module-2');
  });

  it('adds https when the Pinecone host is only a hostname', async () => {
    const calls: string[] = [];
    await queryPineconeHybrid(
      {
        host: 'portfolio-hybrid.svc.example',
        apiKey: 'test-key',
        dense: [0.2],
        sparse: { indices: [1], values: [1] },
      },
      async (url) => {
        calls.push(String(url));
        return new Response(JSON.stringify({ matches: [] }), { status: 200 });
      },
    );
    assert.deepEqual(calls, [
      'https://portfolio-hybrid.svc.example/query',
      'https://portfolio-hybrid.svc.example/query',
    ]);
  });

  it('treats skill and experience questions as resume questions, including a typo', () => {
    assert.equal(isBiographyQuery('wha tare the skills'), true);
    assert.equal(isBiographyQuery('what is the experience'), true);
    assert.equal(isBiographyQuery('how does checkpointing work'), false);
  });

  it('states six years and one month from October 2020 through 13 November 2026', async () => {
    assert.equal(asksForTenure('how many total years of experience'), true);
    assert.match(experienceTenure(new Date(Date.UTC(2026, 10, 13))), /13 November 2026: 6 years and 1 month/);
    assert.match(experienceTenure(new Date(Date.UTC(2026, 10, 13))), /not added again/);
    const result = await searchRequirements('how many total years of experience');
    assert.equal(result.passages[0]?.citation, 'sai-resume#total-experience');
    assert.match(result.passages[0]?.text ?? '', /October 2020/);
    assert.equal(result.passages.some((passage) => passage.citation.startsWith('project-requirements')), false);
  });
});
