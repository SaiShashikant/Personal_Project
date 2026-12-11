import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './load-env.js';
import { sparseVector } from './retrieval/bm25.js';
import { chunkMarkdown } from './retrieval/chunk.js';
import { buildUpsertRecords, upsertPineconeRecords, type PineconeRecord, type UpsertChunk } from './retrieval/pinecone.js';

export async function ingestMarkdown(
  documentId: string,
  markdown: string,
  embed: (text: string) => Promise<number[]>,
  upsert: (records: PineconeRecord[]) => Promise<void>,
): Promise<number> {
  const chunks: UpsertChunk[] = [];
  for (const chunk of chunkMarkdown(documentId, markdown)) {
    chunks.push({ ...chunk, dense: await embed(chunk.text), sparse: sparseVector(chunk.text) });
  }
  const records = buildUpsertRecords(chunks);
  if (records.length > 0) {
    await upsert(records);
  }
  return records.length;
}

export async function ingestRequirementsDocument(): Promise<number> {
  return ingestRepoMarkdown('project-requirements', '../../../PROJECT_REQUIREMENTS.md');
}

export async function ingestResumeDocument(): Promise<number> {
  return ingestRepoMarkdown('sai-resume', '../../../docs/sai-resume.md');
}

export async function ingestKovaadArchitecture(): Promise<number> {
  return ingestRepoMarkdown('architecture-kovaad', '../../../docs/architecture-kovaad.md');
}

export async function ingestSegPaceArchitecture(): Promise<number> {
  return ingestRepoMarkdown('architecture-seg-pace', '../../../docs/architecture-seg-pace.md');
}

export async function ingestSystemsLabArchitecture(): Promise<number> {
  return ingestRepoMarkdown('architecture-systems-lab', '../../../docs/architecture-systems-lab.md');
}

export async function ingestPortfolioProject(): Promise<number> {
  return ingestRepoMarkdown('architecture-portfolio', '../../../docs/architecture-portfolio.md');
}

export async function ingestWhiteboardWalkthrough(): Promise<number> {
  return ingestRepoMarkdown('whiteboard-walkthrough', '../../../docs/whiteboard-walkthrough.md');
}

export async function ingestAllDocumentation(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {
    requirements: await ingestRequirementsDocument(),
    resume: await ingestResumeDocument(),
    kovaad: await ingestKovaadArchitecture(),
    segPace: await ingestSegPaceArchitecture(),
    systemsLab: await ingestSystemsLabArchitecture(),
    portfolio: await ingestPortfolioProject(),
    whiteboard: await ingestWhiteboardWalkthrough(),
  };
  return counts;
}

async function ingestRepoMarkdown(documentId: string, relativePath: string): Promise<number> {
  loadEnv();
  const host = process.env.PINECONE_INDEX_HOST;
  const apiKey = process.env.PINECONE_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!host || !apiKey || !geminiKey) {
    throw new Error('PINECONE_INDEX_HOST, PINECONE_API_KEY, and GEMINI_API_KEY are required to ingest');
  }
  const markdown = readFileSync(resolve(fileURLToPath(new URL(relativePath, import.meta.url))), 'utf8');
  return ingestMarkdown(
    documentId,
    markdown,
    (text) => embedWithGemini(text, geminiKey),
    (records) => upsertPineconeRecords(host, apiKey, records),
  );
}

async function main(): Promise<void> {
  const counts = await ingestAllDocumentation();
  console.log('Ingested documentation suite into Pinecone:', counts);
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

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Ingest failed');
    process.exitCode = 1;
  });
}
