import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FAITHFULNESS_THRESHOLD,
  RELEVANCE_THRESHOLD,
  goldenCases,
  type GoldenCase,
} from './golden-cases.js';

export interface CaseScore {
  id: string;
  faithfulness: number;
  relevance: number;
}

export function scoreCase(passages: { text: string }[], testCase: GoldenCase): CaseScore {
  const fact = testCase.fact.toLowerCase();
  const hit = passages.some((passage) => passage.text.toLowerCase().includes(fact));
  const queryTokens = testCase.query.toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) ?? [];
  const top = passages[0]?.text.toLowerCase() ?? '';
  const relevant = queryTokens.some((token) => token.length > 2 && top.includes(token));
  return { id: testCase.id, faithfulness: hit ? 1 : 0, relevance: relevant || hit ? 1 : 0 };
}

export function averageScores(scores: CaseScore[]): { faithfulness: number; relevance: number } {
  const count = Math.max(scores.length, 1);
  return {
    faithfulness: scores.reduce((sum, score) => sum + score.faithfulness, 0) / count,
    relevance: scores.reduce((sum, score) => sum + score.relevance, 0) / count,
  };
}

export function passesGate(scores: { faithfulness: number; relevance: number }): boolean {
  return scores.faithfulness >= FAITHFULNESS_THRESHOLD && scores.relevance >= RELEVANCE_THRESHOLD;
}

export function requirementsText(): string {
  return readFileSync(resolve(fileURLToPath(new URL('../../../../PROJECT_REQUIREMENTS.md', import.meta.url))), 'utf8');
}

export function datasetFactsAreGrounded(source = requirementsText()): string[] {
  return goldenCases
    .filter((testCase) => !source.includes(testCase.fact))
    .map((testCase) => testCase.id);
}
