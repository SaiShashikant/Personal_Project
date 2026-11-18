import { describe, expect, it } from 'vitest';
import { retrieveFromMcp } from './retrieve-from-mcp.js';

describe('MCP retrieval client', () => {
  it('reads passages and the reranker from a tool call', async () => {
    const fetchImpl: typeof fetch = async (url, init) => {
      expect(String(url)).toBe('http://mcp.test/mcp');
      expect(init?.headers).toMatchObject({ 'mcp-name': 'search_architecture_docs' });
      return new Response(
        JSON.stringify({
          reranker: 'lexical-fallback',
          passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver', score: 0.8 }],
        }),
        { status: 200 },
      );
    };
    await expect(retrieveFromMcp('checkpointing', fetchImpl, 'http://mcp.test')).resolves.toEqual({
      reranker: 'lexical-fallback',
      passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver', score: 0.8 }],
    });
  });

  it('sends a Cloud Run identity token when the MCP server is private', async () => {
    const calls: { url: string; authorization?: string }[] = [];
    const fetchImpl: typeof fetch = async (url, init) => {
      const headers = new Headers(init?.headers);
      calls.push({ url: String(url), authorization: headers.get('authorization') ?? undefined });
      if (String(url).includes('metadata.google.internal')) {
        return new Response('id-token', { status: 200 });
      }
      return new Response(
        JSON.stringify({
          reranker: 'lexical-fallback',
          passages: [{ citation: 'project-requirements#checkpoint', text: 'PostgresSaver', score: 0.8 }],
        }),
        { status: 200 },
      );
    };

    await retrieveFromMcp('checkpointing', fetchImpl, 'https://mcp-server.example.run.app');

    expect(calls[0]?.url).toContain('metadata.google.internal');
    expect(calls[0]?.url).toContain(encodeURIComponent('https://mcp-server.example.run.app'));
    expect(calls[1]?.url).toBe('https://mcp-server.example.run.app/mcp');
    expect(calls[1]?.authorization).toBe('Bearer id-token');
  });
});
