import { createServer, type Server } from 'node:http';
import { readFileSync } from 'node:fs';
import {
  MemoryStore,
  RATE_LIMIT_ENABLED,
  consumeRateLimit,
  readSemanticCache,
  writeSemanticCache,
  type KeyValueStore,
} from '@sai/shared-types';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bm25Scores, hashEmbedding, sparseVector } from './retrieval/bm25.js';
import { chunkMarkdown } from './retrieval/chunk.js';
import { goldenCases } from './eval/golden-cases.js';
import { isBiographyQuery, searchLocalCorpus, type SearchPassage } from './retrieval/hybrid.js';
import { keywordRecall, type KeywordRecall } from './retrieval/recall.js';
import { lexicalRerank } from './retrieval/rerank.js';
import { asksForTenure, experienceTenure } from './retrieval/tenure.js';
import { queryPineconeHybrid } from './retrieval/pinecone.js';
import type { IndexQueue } from './queue/index-queue.js';
import {
  handleMcpRequest,
  type BenchmarkReport,
  type BookingRequest,
  type BookingResult,
  type McpDependencies,
  type SearchResult,
} from './protocol.js';

const BENCHMARK_TARGETS: BenchmarkReport['targets'] = [
  { name: 'semantic_cache_hit_p95_ms', value: 80 },
  { name: 'rag_synthesis_p95_ms', value: 2200 },
  { name: 'mcp_tool_p95_ms', value: 300 },
  { name: 'recall_at_5', value: 0.9 },
];

let measuredRecall: KeywordRecall | null = null;

export function createMcpServer(
  deps: McpDependencies,
  store: KeyValueStore = new MemoryStore(),
  queue: IndexQueue | null = null,
): Server {
  const cachedSearch = async (query: string): Promise<SearchResult> => {
    const cached = await readSemanticCache<SearchResult>(store, `search ${query}`);
    if (cached) {
      return cached;
    }
    const result = await deps.search(query);
    await writeSemanticCache(store, `search ${query}`, result);
    return result;
  };
  return createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (request.method === 'POST' && pathname === '/index') {
      if (!queue) {
        response.writeHead(503, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ error: { message: 'REDIS_URL is required to queue indexing' } }));
        return;
      }
      await queue.enqueue({ documentId: 'project-requirements' });
      response.writeHead(202, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ queued: 'project-requirements' }));
      return;
    }
    if (request.method !== 'POST' || pathname !== '/mcp') {
      response.writeHead(404, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: { message: 'Not found' } }));
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    let body: unknown = {};
    if (raw.trim()) {
      try {
        body = JSON.parse(raw) as unknown;
      } catch {
        response.writeHead(400, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ error: { message: 'Request body must be JSON' } }));
        return;
      }
    }
    const headers = Object.fromEntries(
      Object.entries(request.headers).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
    );
    const forwarded = headers['x-forwarded-for'];
    const ip = forwarded?.split(',')[0]?.trim() || request.socket.remoteAddress || 'unknown';
    if (RATE_LIMIT_ENABLED) {
      const decision = await consumeRateLimit(store, ip);
      if (!decision.allowed) {
        response.writeHead(429, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ error: { message: '429 Too Many Requests' } }));
        return;
      }
    }
    try {
      const result = await handleMcpRequest({ headers, body }, { ...deps, search: cachedSearch });
      response.writeHead(result.status, { 'content-type': 'application/json', ...result.headers });
      response.end(result.body === null ? '' : JSON.stringify(result.body));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'MCP request failed';
      if (!response.headersSent) {
        response.writeHead(500, { 'content-type': 'application/json' });
      }
      response.end(JSON.stringify({ error: { message } }));
    }
  });
}

export function publishedBenchmarks(): BenchmarkReport {
  measuredRecall ??= keywordRecall(loadRequirementsCorpus(), goldenCases);
  return { measured: measuredRecall, targets: BENCHMARK_TARGETS };
}

export async function bookThroughOrchestrator(
  baseUrl: string,
  input: BookingRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<BookingResult> {
  const threadId = input.threadId ?? crypto.randomUUID();
  const resume = typeof input.resume === 'boolean';
  const response = await fetchImpl(
    `${baseUrl.replace(/\/$/, '')}/graph/threads/${encodeURIComponent(threadId)}/${resume ? 'resume' : 'messages'}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(resume ? { resume: input.resume } : { content: `book an intro call: ${input.summary}` }),
    },
  );
  const body = (await response.json().catch(() => ({}))) as {
    status?: string;
    message?: string;
    messages?: { content?: string }[];
  };
  if (!response.ok) {
    throw new Error(body.message ?? `Orchestrator booking failed with HTTP ${response.status}`);
  }
  return {
    threadId,
    status: body.status ?? 'completed',
    message: body.messages?.at(-1)?.content ?? body.message ?? body.status ?? 'Booking updated.',
  };
}

export function loadRequirementsCorpus(moduleUrl = import.meta.url): SearchPassage[] {
  return loadMarkdownCorpus(moduleUrl, '../../../PROJECT_REQUIREMENTS.md', 'project-requirements');
}

export function loadAnswerCorpus(moduleUrl = import.meta.url): SearchPassage[] {
  return [
    ...loadRequirementsCorpus(moduleUrl),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/sai-resume.md', 'sai-resume'),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/architecture-kovaad.md', 'architecture-kovaad'),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/architecture-seg-pace.md', 'architecture-seg-pace'),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/architecture-systems-lab.md', 'architecture-systems-lab'),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/architecture-portfolio.md', 'architecture-portfolio'),
    ...loadMarkdownCorpus(moduleUrl, '../../../docs/whiteboard-walkthrough.md', 'whiteboard-walkthrough'),
  ];
}

function biographyPassages(query: string, resume: SearchPassage[]): SearchPassage[] {
  const normalized = query.toLowerCase();
  const pinned = resume.filter((passage) => {
    const label = `${passage.heading} ${passage.citation}`.toLowerCase();
    if (/\bskills?\b/.test(normalized) && label.includes('skill')) {
      return true;
    }
    return /\bexperience\b/.test(normalized) && label.includes('experience');
  });
  const ranked = bm25Scores(query, resume).flatMap((hit) => {
    const document = resume.find((candidate) => candidate.citation === hit.id);
    return document ? [{ ...document, score: hit.score }] : [];
  });
  const seen = new Set(pinned.map((passage) => passage.citation));
  const passages = [...pinned, ...ranked.filter((passage) => !seen.has(passage.citation))];
  if (!asksForTenure(query)) {
    return passages.slice(0, 8);
  }
  return [
    {
      citation: 'sai-resume#total-experience',
      heading: 'Experience',
      text: experienceTenure(new Date()),
      score: 1,
    },
    ...passages,
  ].slice(0, 8);
}

function loadMarkdownCorpus(moduleUrl: string, relativePath: string, documentId: string): SearchPassage[] {
  const markdown = readFileSync(resolve(fileURLToPath(new URL(relativePath, moduleUrl))), 'utf8');
  return chunkMarkdown(documentId, markdown).map((chunk) => ({ ...chunk, score: 0 }));
}

function keywordPassages(query: string, documents: SearchPassage[]): SearchPassage[] {
  return bm25Scores(query, documents)
    .slice(0, 5)
    .flatMap((hit) => {
      const document = documents.find((candidate) => candidate.citation === hit.id);
      return document ? [{ ...document, score: hit.score }] : [];
    });
}

export async function searchRequirements(query: string, documents = loadAnswerCorpus()): Promise<SearchResult> {
  if (isBiographyQuery(query)) {
    const resume = loadMarkdownCorpus(import.meta.url, '../../../docs/sai-resume.md', 'sai-resume');
    const passages = biographyPassages(query, resume);
    return {
      reranker: 'lexical-fallback',
      passages: passages.map((passage) => ({ text: passage.text, citation: passage.citation, score: passage.score })),
    };
  }
  const host = process.env.PINECONE_INDEX_HOST;
  const apiKey = process.env.PINECONE_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  let passages: SearchPassage[];
  let reranker = 'lexical-fallback';
  if (host && apiKey && geminiKey) {
    try {
      const dense = await embedWithGemini(query, geminiKey);
      const pineconeHits = await queryPineconeHybrid({ host, apiKey, dense, sparse: sparseVector(query) });
      const localKeywordHits = keywordPassages(query, documents);
      const combined = [...pineconeHits, ...localKeywordHits];
      const seen = new Set<string>();
      const deduped: SearchPassage[] = [];
      for (const p of combined) {
        if (!seen.has(p.citation)) {
          seen.add(p.citation);
          deduped.push(p);
        }
      }
      passages = lexicalRerank(
        query,
        deduped.map((passage) => ({ id: passage.citation, ...passage })),
        5,
      ).map((passage) => ({ citation: passage.citation, heading: passage.heading, text: passage.text, score: passage.score }));
    } catch {
      passages = keywordPassages(query, documents);
    }
  } else {
    passages = await searchLocalCorpus(query, documents, { embed: async (text) => hashEmbedding(text) });
    if (passages.length === 0) {
      passages = keywordPassages(query, documents);
    }
  }
  if (process.env.BGE_RERANKER_URL && passages.length > 0) {
    passages = await rerankWithBge(process.env.BGE_RERANKER_URL, query, passages);
    reranker = 'bge-reranker-v2-m3';
  }
  return {
    reranker,
    passages: passages.map((passage) => ({ text: passage.text, citation: passage.citation, score: passage.score })),
  };
}

export function createDefaultDependencies(baseUrl = process.env.ORCHESTRATOR_URL ?? 'http://localhost:4000'): McpDependencies {
  const documents = loadAnswerCorpus();
  return {
    search: (query) => searchRequirements(query, documents),
    benchmarks: publishedBenchmarks,
    bookIntroCall: (input) => bookThroughOrchestrator(baseUrl, input),
  };
}

async function embedWithGemini(text: string, apiKey: string): Promise<number[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ content: { parts: [{ text }] }, outputDimensionality: 768 }),
    },
  );
  if (!response.ok) {
    throw new Error(`Embedding failed with HTTP ${response.status}`);
  }
  const body = (await response.json()) as { embedding?: { values?: number[] } };
  const values = body.embedding?.values ?? [];
  if (values.length !== 768) {
    throw new Error(`Embedding dimension is ${values.length}; expected 768`);
  }
  return values;
}

async function rerankWithBge(url: string, query: string, passages: SearchPassage[]): Promise<SearchPassage[]> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'bge-reranker-v2-m3', query, passages: passages.map((passage) => passage.text) }),
  });
  if (!response.ok) {
    throw new Error(`BGE reranker failed with HTTP ${response.status}`);
  }
  const body = (await response.json()) as { scores?: number[] };
  const scores = body.scores ?? [];
  return passages
    .map((passage, index) => ({ ...passage, score: scores[index] ?? 0 }))
    .sort((left, right) => right.score - left.score)
    .slice(0, 5);
}
