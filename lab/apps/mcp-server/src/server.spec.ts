import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { describe, it } from 'node:test';
import { MemoryStore } from '@sai/shared-types';
import { bookThroughOrchestrator, createMcpServer, searchRequirements } from './server.js';

describe('mcp HTTP server', () => {
  it('queues requirements indexing when Redis is configured and refuses it otherwise', async () => {
    const queued: string[] = [];
    const deps = {
      async search() {
        return { reranker: 'lexical-fallback', passages: [] };
      },
      benchmarks() {
        return { measured: null, targets: [] };
      },
      async bookIntroCall(input: { threadId?: string }) {
        return { threadId: input.threadId ?? 'thread', status: 'interrupted', message: 'paused' };
      },
    };
    const refused = createMcpServer(deps);
    await new Promise<void>((resolve) => refused.listen(0, '127.0.0.1', resolve));
    const refusedPort = portOf(refused);
    try {
      const response = await fetch(`http://127.0.0.1:${refusedPort}/index`, { method: 'POST' });
      assert.equal(response.status, 503);
    } finally {
      await closeServer(refused);
    }

    const queuedServer = createMcpServer(deps, new MemoryStore(), {
      async enqueue(job) {
        queued.push(job.documentId);
      },
    });
    await new Promise<void>((resolve) => queuedServer.listen(0, '127.0.0.1', resolve));
    const queuedPort = portOf(queuedServer);
    try {
      const response = await fetch(`http://127.0.0.1:${queuedPort}/index`, { method: 'POST' });
      assert.equal(response.status, 202);
      assert.deepEqual(queued, ['project-requirements']);
    } finally {
      await closeServer(queuedServer);
    }
  });

  it('allows a 16th call from the same IP while the hourly cap is off', async () => {
    const server = createMcpServer({
      async search() {
        return { reranker: 'lexical-fallback', passages: [] };
      },
      benchmarks() {
        return { measured: null, targets: [] };
      },
      async bookIntroCall(input) {
        return { threadId: input.threadId ?? 'thread', status: 'interrupted', message: 'paused' };
      },
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    try {
      let status = 0;
      for (let attempt = 0; attempt < 16; attempt += 1) {
        const response = await fetch(`http://127.0.0.1:${port}/mcp`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'mcp-method': 'tools/list',
            'x-forwarded-for': '203.0.113.40',
          },
          body: '{}',
        });
        status = response.status;
      }
      assert.equal(status, 200);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });

  it('reuses a search result for the same question', async () => {
    let calls = 0;
    const server = createMcpServer({
      async search() {
        calls += 1;
        return { reranker: 'lexical-fallback', passages: [{ text: 'Kovaad', citation: 'project-requirements#kovaad', score: 1 }] };
      },
      benchmarks() {
        return { measured: null, targets: [] };
      },
      async bookIntroCall(input) {
        return { threadId: input.threadId ?? 'thread', status: 'interrupted', message: 'paused' };
      },
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const call = (query: string) =>
      fetch(`http://127.0.0.1:${port}/mcp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'mcp-method': 'tools/call', 'mcp-name': 'search_architecture_docs' },
        body: JSON.stringify({ arguments: { query } }),
      });
    try {
      assert.equal((await call('What is Kovaad?')).status, 200);
      assert.equal((await call('what is kovaad')).status, 200);
      assert.equal(calls, 1);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });

  it('lists tools without issuing a session id', async () => {
    const server = createMcpServer({
      async search() {
        return { reranker: 'lexical-fallback', passages: [] };
      },
      benchmarks() {
        return { measured: null, targets: [] };
      },
      async bookIntroCall(input) {
        return { threadId: input.threadId ?? 'thread', status: 'interrupted', message: 'paused' };
      },
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    try {
      const response = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'mcp-method': 'tools/list' },
        body: '{}',
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('mcp-session-id'), null);
      const body = (await response.json()) as { tools: unknown[] };
      assert.equal(body.tools.length, 3);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });

  it('pauses the orchestrator booking until resume is sent', async () => {
    const calls: { url: string; body: unknown }[] = [];
    const fetchImpl: typeof fetch = async (url, init) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      const resume = String(url).endsWith('/resume');
      return new Response(
        JSON.stringify({
          status: resume ? 'completed' : 'interrupted',
          messages: [{ content: resume ? 'Intro call booked.' : 'Tuesday at 3' }],
        }),
        { status: resume ? 200 : 201 },
      );
    };

    const paused = await bookThroughOrchestrator(
      'http://orchestrator.test',
      { summary: 'Tuesday at 3', threadId: 'thread-mcp' },
      fetchImpl,
    );
    assert.equal(paused.status, 'interrupted');
    assert.equal(calls[0]?.url, 'http://orchestrator.test/graph/threads/thread-mcp/messages');
    assert.deepEqual(calls[0]?.body, { content: 'book an intro call: Tuesday at 3' });

    const booked = await bookThroughOrchestrator(
      'http://orchestrator.test',
      { summary: 'Tuesday at 3', threadId: 'thread-mcp', resume: true },
      fetchImpl,
    );
    assert.equal(booked.message, 'Intro call booked.');
    assert.deepEqual(calls[1]?.body, { resume: true });
  });

  it('uses local documents when the Pinecone host cannot be reached', async () => {
    const saved = {
      host: process.env.PINECONE_INDEX_HOST,
      key: process.env.PINECONE_API_KEY,
      gemini: process.env.GEMINI_API_KEY,
    };
    process.env.PINECONE_INDEX_HOST = 'portfolio-hybrid.svc.example';
    process.env.PINECONE_API_KEY = 'test-key';
    process.env.GEMINI_API_KEY = 'test-key';
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error('pinecone down');
    };
    try {
      const result = await searchRequirements('how does checkpointing work', [
        {
          citation: 'docs#checkpoint',
          heading: 'Checkpoint',
          text: 'PostgresSaver keeps the checkpointing row after every node.',
          score: 0,
        },
      ]);
      assert.equal(result.passages[0]?.citation, 'docs#checkpoint');
    } finally {
      globalThis.fetch = originalFetch;
      restore('PINECONE_INDEX_HOST', saved.host);
      restore('PINECONE_API_KEY', saved.key);
      restore('GEMINI_API_KEY', saved.gemini);
    }
  });

  it('cites a requirements section for an exact header token', async () => {
    const saved = {
      host: process.env.PINECONE_INDEX_HOST,
      key: process.env.PINECONE_API_KEY,
      gemini: process.env.GEMINI_API_KEY,
    };
    delete process.env.PINECONE_INDEX_HOST;
    delete process.env.PINECONE_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const result = await searchRequirements('Mcp-Method');
      assert.equal(
        result.passages.some(
          (passage) => passage.citation.startsWith('project-requirements#') && passage.text.includes('Mcp-Method'),
        ),
        true,
      );
    } finally {
      restore('PINECONE_INDEX_HOST', saved.host);
      restore('PINECONE_API_KEY', saved.key);
      restore('GEMINI_API_KEY', saved.gemini);
    }
  });
});

function portOf(server: Server): number {
  const address = server.address();
  return typeof address === 'object' && address ? address.port : 0;
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}

function restore(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}
