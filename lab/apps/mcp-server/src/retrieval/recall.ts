import { hashEmbedding } from './bm25.js';
import { rankLocalPassages, type LocalDocument } from './hybrid.js';

export interface KeywordRecall {
  retriever: 'local-hybrid';
  recallAt5: number;
  denseOnlyRecallAt5: number;
  queries: number;
  hits: number;
}

export function keywordRecall(
  documents: LocalDocument[],
  cases: { query: string; fact: string }[],
): KeywordRecall {
  let hits = 0;
  let denseHits = 0;
  for (const item of cases) {
    const fact = item.fact.toLowerCase();
    const hybrid = rankLocalPassages(item.query, documents, hashEmbedding, 'hybrid', 5);
    const dense = rankLocalPassages(item.query, documents, hashEmbedding, 'dense', 5);
    if (hybrid.some((passage) => passage.text.toLowerCase().includes(fact))) {
      hits += 1;
    }
    if (dense.some((passage) => passage.text.toLowerCase().includes(fact))) {
      denseHits += 1;
    }
  }
  const queries = cases.length;
  return {
    retriever: 'local-hybrid',
    recallAt5: queries === 0 ? 0 : hits / queries,
    denseOnlyRecallAt5: queries === 0 ? 0 : denseHits / queries,
    queries,
    hits,
  };
}
