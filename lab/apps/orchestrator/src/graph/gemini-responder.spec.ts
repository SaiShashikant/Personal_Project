import { HumanMessage } from '@langchain/core/messages';
import { GEMINI_TIMEOUT_MS, REPLY_MAX_OUTPUT_TOKENS, groundingInstruction, respondWithGemini, stripCitations } from './gemini-responder.js';

describe('gemini responder', () => {
  it('strips file citations and document locations from output text', () => {
    const raw = 'LangChain orchestrated Gemini, OpenAI, and Anthropic models alongside Pinecone vector search over session context for continuous, guided interactions [sai-resume#sai-shashikant-experience-full-stack-ai-engineer-kovaad-technologies-private-limited-6]. It combined this with real-time streaming speech-to-text and text-to-speech pipelines directly within the interactive session loop [sai-resume#sai-shashikant-experience-full-stack-ai-engineer-kovaad-technologies-private-limited-6].';
    const cleaned = stripCitations(raw);
    expect(cleaned).not.toContain('sai-resume');
    expect(cleaned).not.toContain('[');
    expect(cleaned).not.toContain(']');
    expect(cleaned).toBe('LangChain orchestrated Gemini, OpenAI, and Anthropic models alongside Pinecone vector search over session context for continuous, guided interactions. It combined this with real-time streaming speech-to-text and text-to-speech pipelines directly within the interactive session loop.');
  });

  it('grounds the request in retrieved passages and waits long enough to finish', async () => {
    let requestBody = '';
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      requestBody = String(init?.body ?? '');
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'PostgresSaver keeps the thread [project-requirements#checkpoint].' }] } }],
          usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 8 },
        }),
      );
    }) as typeof fetch;

    process.env.GEMINI_API_KEY = 'test-key';
    const text = await respondWithGemini(
      [new HumanMessage('how does checkpointing work')],
      {
        reranker: 'lexical-fallback',
        passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver keeps the thread.', score: 0.91 }],
      },
      fetchImpl,
    );

    const body = JSON.parse(requestBody) as {
      systemInstruction: { parts: { text: string }[] };
      generationConfig: { maxOutputTokens: number };
    };
    expect(body.systemInstruction.parts[0]?.text).toContain('current portfolio project');
    expect(body.generationConfig.maxOutputTokens).toBe(REPLY_MAX_OUTPUT_TOKENS);
    expect(body.systemInstruction.parts[0]?.text).toContain('total duration');
    expect(body.systemInstruction.parts[0]?.text).toContain('project-requirements#checkpoint');
    expect(body.systemInstruction.parts[0]?.text).toContain('PostgresSaver keeps the thread.');
    expect(text).toContain('PostgresSaver');
    expect(GEMINI_TIMEOUT_MS).toBe(60_000);
  });

  it('includes the Gemini error message when the API rejects the key', async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ error: { message: 'API key not valid. Please pass a valid API key.' } }), {
        status: 400,
      });
    process.env.GEMINI_API_KEY = 'test-key';
    await expect(respondWithGemini([new HumanMessage('What is Kovaad?')], null, fetchImpl)).rejects.toThrow(
      'Gemini reply failed with HTTP 400: API key not valid. Please pass a valid API key.',
    );
  });

  it('tells the model when retrieval returned nothing', () => {
    expect(groundingInstruction(null)).toContain('do not cover');
    expect(groundingInstruction({ reranker: 'unavailable', passages: [] })).toContain('do not cover');
  });
});
