import { goldenCases } from './golden-cases.js';
import { judgeFaithfulness } from './judge.js';
import { averageScores, passesGate, scoreCase, type CaseScore } from './score.js';
import { searchRequirements } from '../server.js';

const judgeMode = process.env.EVAL_JUDGE === 'gemini';
const geminiKey = process.env.GEMINI_API_KEY ?? '';
delete process.env.PINECONE_INDEX_HOST;
delete process.env.PINECONE_API_KEY;
if (!judgeMode) {
  delete process.env.GEMINI_API_KEY;
}

const scores: CaseScore[] = [];
for (const testCase of goldenCases) {
  const result = await searchRequirements(testCase.query);
  if (judgeMode) {
    if (!geminiKey) {
      console.error('EVAL_JUDGE=gemini requires GEMINI_API_KEY');
      process.exitCode = 1;
      break;
    }
    const judged = await judgeFaithfulness(
      {
        query: testCase.query,
        fact: testCase.fact,
        passages: result.passages.map((passage) => passage.text),
      },
      { apiKey: geminiKey },
    );
    scores.push({ id: testCase.id, ...judged });
    continue;
  }
  scores.push(scoreCase(result.passages, testCase));
}
const average = averageScores(scores);
const missed = scores.filter((score) => score.faithfulness < 1).map((score) => score.id);
console.log(
  `scorer=${judgeMode ? 'gemini-judge' : 'grounded-passage'} cases=${scores.length} faithfulness=${average.faithfulness.toFixed(3)} relevance=${average.relevance.toFixed(3)}`,
);
if (missed.length > 0 && !judgeMode) {
  console.log(`missed=${missed.join(',')}`);
}
if (!passesGate(average)) {
  process.exitCode = 1;
}
