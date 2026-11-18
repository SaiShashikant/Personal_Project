import { fuseHybridScores, type SearchPassage } from './hybrid.js';
import type { SparseVector } from './bm25.js';

export interface PineconeQuery {
  host: string;
  apiKey: string;
  dense: number[];
  sparse: SparseVector;
}

export interface UpsertChunk {
  citation: string;
  heading: string;
  text: string;
  dense: number[];
  sparse: SparseVector;
}

export interface PineconeRecord {
  id: string;
  values: number[];
  sparseValues: SparseVector;
  metadata: { citation: string; heading: string; text: string };
}

export function pineconeHost(host: string): string {
  const trimmed = host.trim().replace(/\/$/, '');
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export async function queryPineconeHybrid(
  query: PineconeQuery,
  fetchImpl: typeof fetch = fetch,
): Promise<SearchPassage[]> {
  const host = pineconeHost(query.host);
  const [denseMatches, sparseMatches] = await Promise.all([
    postQuery(fetchImpl, host, query.apiKey, { vector: query.dense, topK: 25, includeMetadata: true }),
    postQuery(fetchImpl, host, query.apiKey, {
      vector: sparseCarrier(query.dense),
      sparseVector: query.sparse,
      topK: 25,
      includeMetadata: true,
    }),
  ]);
  const metadata = new Map<string, { text: string; citation: string }>();
  for (const match of [...denseMatches, ...sparseMatches]) {
    metadata.set(match.id, { text: match.text, citation: match.citation });
  }
  return fuseHybridScores(denseMatches, sparseMatches).flatMap((hit) => {
    const passage = metadata.get(hit.id);
    return passage ? [{ citation: passage.citation, heading: '', text: passage.text, score: hit.score }] : [];
  });
}

export async function upsertPineconeRecords(
  host: string,
  apiKey: string,
  records: PineconeRecord[],
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const response = await fetchImpl(`${pineconeHost(host)}/vectors/upsert`, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify({ vectors: records }),
  });
  if (!response.ok) {
    throw new Error(`Pinecone upsert failed with HTTP ${response.status}`);
  }
}

export function buildUpsertRecords(chunks: UpsertChunk[]): PineconeRecord[] {
  return chunks.map((chunk) => ({
    id: chunk.citation,
    values: chunk.dense,
    sparseValues: mergeSparse(chunk.sparse),
    metadata: { citation: chunk.citation, heading: chunk.heading, text: chunk.text },
  }));
}

async function postQuery(
  fetchImpl: typeof fetch,
  host: string,
  apiKey: string,
  body: Record<string, unknown>,
): Promise<{ id: string; score: number; text: string; citation: string }[]> {
  const response = await fetchImpl(`${host}/query`, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Pinecone query failed with HTTP ${response.status}: ${detail.slice(0, 180)}`);
  }
  const payload = (await response.json()) as {
    matches?: { id?: string; score?: number; metadata?: { text?: string; citation?: string } }[];
  };
  return (payload.matches ?? []).flatMap((match) => {
    if (!match.id) {
      return [];
    }
    return [
      {
        id: match.id,
        score: match.score ?? 0,
        text: match.metadata?.text ?? '',
        citation: match.metadata?.citation ?? match.id,
      },
    ];
  });
}

function sparseCarrier(dense: number[]): number[] {
  const carrier = dense.map(() => 0);
  if (carrier.length > 0) {
    carrier[0] = 1e-6;
  }
  return carrier;
}

function mergeSparse(sparse: SparseVector): SparseVector {
  const weights = new Map<number, number>();
  sparse.indices.forEach((index, position) => {
    weights.set(index, (weights.get(index) ?? 0) + (sparse.values[position] ?? 0));
  });
  const indices = [...weights.keys()].sort((left, right) => left - right);
  return { indices, values: indices.map((index) => weights.get(index) ?? 0) };
}
