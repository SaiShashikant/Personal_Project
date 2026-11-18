import type { RetrievedContext } from './conversation-graph.js';

const METADATA_IDENTITY =
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';

async function cloudRunAuthorization(baseUrl: string, fetchImpl: typeof fetch): Promise<{ authorization: string } | undefined> {
  const origin = new URL(baseUrl).origin;
  if (!origin.startsWith('https://')) {
    return undefined;
  }
  const response = await fetchImpl(`${METADATA_IDENTITY}?audience=${encodeURIComponent(origin)}`, {
    headers: { 'Metadata-Flavor': 'Google' },
  });
  if (!response.ok) {
    throw new Error(`Cloud Run identity token failed with HTTP ${response.status}`);
  }
  const token = (await response.text()).trim();
  if (!token) {
    throw new Error('Cloud Run identity token was empty');
  }
  return { authorization: `Bearer ${token}` };
}

export async function retrieveFromMcp(
  query: string,
  fetchImpl: typeof fetch = fetch,
  baseUrl = process.env.MCP_SERVER_URL ?? 'http://localhost:5001',
): Promise<RetrievedContext> {
  const authorization = await cloudRunAuthorization(baseUrl, fetchImpl);
  const response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'mcp-method': 'tools/call',
      'mcp-name': 'search_architecture_docs',
      ...authorization,
    },
    body: JSON.stringify({ arguments: { query } }),
  });
  const body = (await response.json().catch(() => null)) as {
    reranker?: unknown;
    passages?: unknown;
    error?: { message?: string };
  } | null;
  if (!response.ok || !body) {
    throw new Error(body?.error?.message ?? `MCP search failed with HTTP ${response.status}`);
  }
  const passages = Array.isArray(body.passages)
    ? body.passages.flatMap((item) => {
        if (typeof item !== 'object' || item === null) {
          return [];
        }
        const record = item as { citation?: unknown; text?: unknown; score?: unknown };
        if (typeof record.citation !== 'string' || typeof record.text !== 'string' || typeof record.score !== 'number') {
          return [];
        }
        return [{ citation: record.citation, text: record.text, score: record.score }];
      })
    : [];
  return {
    reranker: typeof body.reranker === 'string' ? body.reranker : 'lexical-fallback',
    passages,
  };
}
