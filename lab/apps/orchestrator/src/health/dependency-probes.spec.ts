import {
  checkGemini,
  checkLangfuse,
  checkPinecone,
  checkSupabase,
  checkUpstash,
  type ProbePorts,
} from './dependency-probes.js';

const env: ProbePorts['env'] = {
  DATABASE_URL: 'postgresql://postgres.project:db-password@pooler.supabase.com:5432/postgres',
  GEMINI_API_KEY: 'gemini-key',
  UPSTASH_REDIS_REST_URL: 'https://example.upstash.io',
  UPSTASH_REDIS_REST_TOKEN: 'upstash-token',
  PINECONE_API_KEY: 'pinecone-key',
  PINECONE_INDEX_NAME: 'portfolio-hybrid',
  LANGFUSE_PUBLIC_KEY: 'pk-lf-public',
  LANGFUSE_SECRET_KEY: 'sk-lf-secret',
  LANGFUSE_BASE_URL: 'https://us.cloud.langfuse.com',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function ports(overrides: Partial<ProbePorts> = {}): ProbePorts {
  return {
    env,
    fetch: vi.fn(),
    query: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe('dependency probes', () => {
  it('checks Supabase with SELECT 1', async () => {
    const query = vi.fn(async () => undefined);
    await expect(checkSupabase(ports({ query }))).resolves.toEqual({ message: 'select 1' });
    expect(query).toHaveBeenCalledWith(env.DATABASE_URL, 'SELECT 1');
  });

  it('reports Supabase down without revealing the connection string', async () => {
    const query = vi.fn(async () => {
      throw new Error(`connect failed for ${env.DATABASE_URL}`);
    });

    await expect(checkSupabase(ports({ query }))).rejects.toThrow(/connect failed/);
    await expect(checkSupabase(ports({ query }))).rejects.not.toThrow(/db-password/);
  });

  it('accepts Gemini when gemini-3.8-flash is listed', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ models: [{ name: 'models/gemini-3.8-flash' }] }),
    );

    await expect(checkGemini(ports({ fetch: fetchImpl }))).resolves.toEqual({
      model: 'gemini-3.8-flash',
    });
  });

  it('rejects Gemini when the required model is missing', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ models: [{ name: 'models/other' }] }));

    await expect(checkGemini(ports({ fetch: fetchImpl }))).rejects.toThrow(/gemini-3.8-flash/);
  });

  it('accepts Upstash when PING returns PONG', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ result: 'PONG' }));

    await expect(checkUpstash(ports({ fetch: fetchImpl }))).resolves.toEqual({ result: 'PONG' });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.upstash.io/ping');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer upstash-token');
  });

  it('rejects Upstash without revealing the token', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ result: 'NOPE', token: 'upstash-token' }, 401));

    await expect(checkUpstash(ports({ fetch: fetchImpl }))).rejects.toThrow(/upstash/i);
    await expect(checkUpstash(ports({ fetch: fetchImpl }))).rejects.not.toThrow(/upstash-token/);
  });

  it('accepts Pinecone when the hybrid index is ready', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        status: { ready: true, state: 'Ready' },
        schema: {
          fields: {
            _values: { type: 'dense_vector', dimension: 768, metric: 'dotproduct' },
            _sparse_values: { type: 'sparse_vector' },
          },
        },
      }),
    );

    await expect(checkPinecone(ports({ fetch: fetchImpl }))).resolves.toEqual({
      index: 'portfolio-hybrid',
      dimension: 768,
      metric: 'dotproduct',
      sparse: true,
    });
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('Api-Key')).toBe('pinecone-key');
    expect(new Headers(init.headers).get('X-Pinecone-Api-Version')).toBe('2026-07');
  });

  it('rejects Pinecone when the dense schema is wrong', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        status: { ready: true, state: 'Ready' },
        schema: {
          fields: {
            _values: { type: 'dense_vector', dimension: 1024, metric: 'cosine' },
          },
        },
      }),
    );

    await expect(checkPinecone(ports({ fetch: fetchImpl }))).rejects.toThrow(/768/);
  });

  it('accepts Langfuse when the project key pair is valid', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ name: 'sai-ai-systems-lab' }] }));

    await expect(checkLangfuse(ports({ fetch: fetchImpl }))).resolves.toEqual({
      project: 'sai-ai-systems-lab',
    });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://us.cloud.langfuse.com/api/public/projects');
    expect(new Headers(init.headers).get('authorization')).toMatch(/^Basic /);
  });

  it('uses LANGFUSE_BASEURL when LANGFUSE_BASE_URL is absent', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ data: [{ name: 'lab' }] }));
    const { LANGFUSE_BASE_URL: _ignored, ...rest } = env;

    await checkLangfuse(
      ports({
        env: { ...rest, LANGFUSE_BASEURL: 'https://cloud.langfuse.com' },
        fetch: fetchImpl,
      }),
    );

    const [url] = fetchImpl.mock.calls[0] as [string];
    expect(url).toBe('https://cloud.langfuse.com/api/public/projects');
  });

  it('rejects Langfuse when the keys are refused', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: 'Unauthorized sk-lf-secret' }, 401));

    await expect(checkLangfuse(ports({ fetch: fetchImpl }))).rejects.toThrow(/401/);
    await expect(checkLangfuse(ports({ fetch: fetchImpl }))).rejects.not.toThrow(/sk-lf-secret/);
  });
});
