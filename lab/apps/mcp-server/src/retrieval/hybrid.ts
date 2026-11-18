import { bm25Scores } from './bm25.js';
import { lexicalRerank } from './rerank.js';

export interface RankedHit {
  id: string;
  score: number;
}

export interface SearchPassage {
  citation: string;
  heading: string;
  text: string;
  score: number;
}

export interface LocalDocument {
  citation: string;
  heading: string;
  text: string;
}

const BIOGRAPHY_QUERY = /\b(skills?|experience|career|background|education|resume|employment|jobs?)\b/i;

export function isBiographyQuery(query: string): boolean {
  if (/command\s*\(|\bresume\s*:\s*(true|false)/i.test(query)) {
    return false;
  }
  return BIOGRAPHY_QUERY.test(query);
}

export function fuseHybridScores(dense: RankedHit[], sparse: RankedHit[], alpha = 0.5): RankedHit[] {
  const denseNorm = normalize(dense);
  const sparseNorm = normalize(sparse);
  const ids = new Set([...denseNorm.keys(), ...sparseNorm.keys()]);
  return [...ids]
    .map((id) => ({
      id,
      score: alpha * (denseNorm.get(id) ?? 0) + (1 - alpha) * (sparseNorm.get(id) ?? 0),
    }))
    .filter((hit) => hit.score > 0)
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id))
    .slice(0, 25);
}

export function rankLocalPassages(
  query: string,
  documents: LocalDocument[],
  embed: (text: string) => number[],
  mode: 'hybrid' | 'dense' = 'hybrid',
  limit = 5,
): SearchPassage[] {
  const queryVector = embed(query);
  const dense: RankedHit[] = documents.map((document) => ({
    id: document.citation,
    score: dot(queryVector, embed(document.text)),
  }));
  if (mode === 'dense') {
    const byCitation = new Map(documents.map((document) => [document.citation, document]));
    return dense
      .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id))
      .slice(0, limit)
      .flatMap((hit) => {
        const document = byCitation.get(hit.id);
        return document ? [{ citation: document.citation, heading: document.heading, text: document.text, score: hit.score }] : [];
      });
  }
  const fused = fuseHybridScores(dense, bm25Scores(query, documents));
  const byCitation = new Map(documents.map((document) => [document.citation, document]));
  const candidates = fused.flatMap((hit) => {
    const document = byCitation.get(hit.id);
    return document ? [{ id: document.citation, ...document, score: hit.score }] : [];
  });
  return lexicalRerank(query, candidates, limit).map((hit) => ({
    citation: hit.citation,
    heading: hit.heading,
    text: hit.text,
    score: hit.score,
  }));
}

export async function searchLocalCorpus(
  query: string,
  documents: LocalDocument[],
  options: { embed: (text: string) => Promise<number[]> },
): Promise<SearchPassage[]> {
  const queryVector = await options.embed(query);
  const dense: RankedHit[] = [];
  for (const document of documents) {
    dense.push({ id: document.citation, score: dot(queryVector, await options.embed(document.text)) });
  }
  const fused = fuseHybridScores(dense, bm25Scores(query, documents));
  const byCitation = new Map(documents.map((document) => [document.citation, document]));
  const candidates = fused.flatMap((hit) => {
    const document = byCitation.get(hit.id);
    return document ? [{ id: document.citation, ...document, score: hit.score }] : [];
  });
  return lexicalRerank(query, candidates, 5).map((hit) => ({
    citation: hit.citation,
    heading: hit.heading,
    text: hit.text,
    score: hit.score,
  }));
}

function normalize(hits: RankedHit[]): Map<string, number> {
  const max = Math.max(...hits.map((hit) => hit.score), 0);
  const scores = new Map<string, number>();
  for (const hit of hits) {
    scores.set(hit.id, max > 0 ? hit.score / max : 0);
  }
  return scores;
}

function dot(left: number[], right: number[]): number {
  const width = Math.min(left.length, right.length);
  let score = 0;
  for (let index = 0; index < width; index += 1) {
    score += (left[index] ?? 0) * (right[index] ?? 0);
  }
  return score;
}
