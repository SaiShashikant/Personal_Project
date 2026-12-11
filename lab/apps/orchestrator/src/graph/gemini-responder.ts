import { type BaseMessage } from '@langchain/core/messages';
import { messageText, type RetrievedContext } from './conversation-graph.js';
import { noteGeminiUsage } from '../trace/turn-trace.js';

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent';
export const GEMINI_TIMEOUT_MS = 60_000;
const PASSAGE_LIMIT = 1200;
const PASSAGE_COUNT = 6;
export const REPLY_MAX_OUTPUT_TOKENS = 1024;

export function stripCitations(text: string): string {
  return text
    .replace(/\s*\[[^\]]+#[^\]]*\]/g, '')
    .replace(/\s*\[(sai-resume|project-requirements|architecture-[a-z-]+|whiteboard-[a-z-]+)[^\]]*\]/gi, '')
    .trim();
}

export function groundingInstruction(context?: RetrievedContext | null): string {
  if (!context || context.passages.length === 0) {
    return 'No passages were retrieved. Say that the indexed documents do not cover the question.';
  }
  const blocks = context.passages.slice(0, PASSAGE_COUNT).map(
    (passage) => `[${passage.citation}] score=${passage.score.toFixed(3)}\n${passage.text.slice(0, PASSAGE_LIMIT)}`,
  );
  return [
    'Answer from the retrieved passages about Sai and the current portfolio project.',
    'Include the concrete details those passages contain: the page or product, what Sai built, the stack, and the dates. Use several sentences when the passages have that detail. Do not stop at a vague summary.',
    'No headings and no bullet lists.',
    'Do NOT include citation IDs, bracketed file paths, or file locations in the response. Answer directly in clean, natural prose.',
    'Only define or introduce Kovaad ("Ko-VaaD is an AI-powered communication and conversation training platform designed to help children with autism build real-world conversation skills (kovaad.ai)") when the user specifically asks "What is Kovaad?" or asks for an introduction/overview of the platform. For any other questions (such as specific technical features, real-time voice streaming, progress reports, state machines, architecture, latency, or metrics), answer the specific question directly without repeating or prepending this introductory description.',
    'When a passage states a total duration or count, use that figure. Do not substitute a shorter estimate.',
    'If the passages do not contain the answer, say that the indexed documents do not cover it.',
    ...blocks,
  ].join('\n\n');
}

async function geminiFailure(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  const detail = body?.error?.message?.replace(/\s+/g, ' ').trim();
  const prefix = `Gemini reply failed with HTTP ${response.status}`;
  return detail ? `${prefix}: ${detail.slice(0, 180)}` : prefix;
}

export async function respondWithGemini(
  messages: BaseMessage[],
  context?: RetrievedContext | null,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  const response = await fetchImpl(`${GEMINI_URL}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: groundingInstruction(context) }] },
      generationConfig: {
        maxOutputTokens: REPLY_MAX_OUTPUT_TOKENS,
        temperature: 0.4,
        thinkingConfig: { thinkingBudget: 0 },
      },
      contents: messages
        .filter((message) => message.getType() === 'human' || message.getType() === 'ai')
        .map((message) => ({
          role: message.getType() === 'human' ? 'user' : 'model',
          parts: [{ text: messageText(message) }],
        })),
    }),
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(await geminiFailure(response));
  }

  const body = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  if (typeof body.usageMetadata?.promptTokenCount === 'number') {
    noteGeminiUsage(body.usageMetadata.promptTokenCount, body.usageMetadata.candidatesTokenCount ?? 0);
  }
  const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';
  if (!text.trim()) {
    throw new Error('Gemini returned an empty reply');
  }
  const cleaned = stripCitations(text);
  return cleaned.length > 0 ? cleaned : text.trim();
}
