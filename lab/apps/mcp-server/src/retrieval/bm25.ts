export interface SparseVector {
  indices: number[];
  values: number[];
}

interface Bm25Document {
  citation: string;
  tokens: string[];
  termFrequency: Map<string, number>;
}

const K1 = 1.2;
const B = 0.75;

export function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) ?? [];
}

export function hashEmbedding(text: string, dimensions = 32): number[] {
  const vector = Array.from({ length: dimensions }, () => 0);
  for (const token of tokenize(text)) {
    const index = tokenIndex(token) % dimensions;
    const current = vector[index] ?? 0;
    vector[index] = current + 1;
  }
  return vector;
}

export function sparseVector(text: string): SparseVector {
  const weights = new Map<number, number>();
  for (const token of tokenize(text)) {
    const index = tokenIndex(token);
    weights.set(index, (weights.get(index) ?? 0) + 1);
  }
  const indices = [...weights.keys()].sort((left, right) => left - right);
  return { indices, values: indices.map((index) => weights.get(index) ?? 0) };
}

export function bm25Scores(query: string, documents: { citation: string; text: string }[]): { id: string; score: number }[] {
  const corpus = documents.map((document) => {
    const tokens = tokenize(document.text);
    const termFrequency = new Map<string, number>();
    for (const token of tokens) {
      termFrequency.set(token, (termFrequency.get(token) ?? 0) + 1);
    }
    return { citation: document.citation, tokens, termFrequency } satisfies Bm25Document;
  });
  const averageLength = corpus.reduce((sum, document) => sum + document.tokens.length, 0) / Math.max(corpus.length, 1);
  const documentFrequency = new Map<string, number>();
  for (const document of corpus) {
    for (const token of document.termFrequency.keys()) {
      documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
    }
  }
  const queryTokens = tokenize(query);
  return corpus
    .map((document) => ({
      id: document.citation,
      score: queryTokens.reduce((score, token) => {
        const frequency = document.termFrequency.get(token) ?? 0;
        if (!frequency) {
          return score;
        }
        const docs = documentFrequency.get(token) ?? 0;
        const idf = Math.log((corpus.length - docs + 0.5) / (docs + 0.5) + 1);
        const denominator = frequency + K1 * (1 - B + (B * document.tokens.length) / Math.max(averageLength, 1));
        return score + (idf * (frequency * (K1 + 1))) / denominator;
      }, 0),
    }))
    .filter((hit) => hit.score > 0)
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));
}

function tokenIndex(token: string): number {
  let hash = 2166136261;
  for (const char of token) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
