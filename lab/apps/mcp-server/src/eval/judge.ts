export interface JudgeScore {
  faithfulness: number;
  relevance: number;
}

export async function judgeFaithfulness(
  input: { query: string; fact: string; passages: string[] },
  options: { apiKey: string; fetchImpl?: typeof fetch },
): Promise<JudgeScore> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const response = await fetchImpl(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(options.apiKey)}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: [
                  'Score this retrieval context. Return JSON only: {"faithfulness": number, "relevance": number}.',
                  'faithfulness is 1 when the passages contain the fact verbatim enough to support it, otherwise 0.',
                  'relevance is 1 when the passages address the query, otherwise 0.',
                  `Query: ${input.query}`,
                  `Fact: ${input.fact}`,
                  `Passages:\n${input.passages.join('\n---\n')}`,
                ].join('\n'),
              },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    },
  );
  const body = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  if (!response.ok) {
    throw new Error(`Gemini judge failed with HTTP ${response.status}`);
  }
  const text = body.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
  const parsed = JSON.parse(text) as { faithfulness?: unknown; relevance?: unknown };
  return { faithfulness: unit(parsed.faithfulness), relevance: unit(parsed.relevance) };
}

function unit(value: unknown): number {
  const score = typeof value === 'number' ? value : 0;
  if (score >= 1) {
    return 1;
  }
  if (score <= 0) {
    return 0;
  }
  return score;
}
