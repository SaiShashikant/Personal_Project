import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { HealthModule } from './health.module.js';
import { PROBE_PORTS, type ProbePorts } from './probe-ports.js';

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

function healthyFetch(url: string | URL | Request): Promise<Response> {
  const href = url instanceof Request ? url.url : url.toString();
  if (href.includes('generativelanguage.googleapis.com')) {
    return Promise.resolve(Response.json({ models: [{ name: 'models/gemini-3.8-flash' }] }));
  }
  if (href.includes('upstash.io')) {
    return Promise.resolve(Response.json({ result: 'PONG' }));
  }
  if (href.includes('api.pinecone.io')) {
    return Promise.resolve(
      Response.json({
        status: { ready: true, state: 'Ready' },
        schema: {
          fields: {
            _values: { type: 'dense_vector', dimension: 768, metric: 'dotproduct' },
            _sparse_values: { type: 'sparse_vector' },
          },
        },
      }),
    );
  }
  if (href.includes('langfuse.com')) {
    return Promise.resolve(Response.json({ data: [{ name: 'sai-ai-systems-lab' }] }));
  }
  return Promise.resolve(new Response('missing', { status: 404 }));
}

async function createApp(ports: ProbePorts): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [HealthModule],
  })
    .overrideProvider(PROBE_PORTS)
    .useValue(ports)
    .compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  return app;
}

describe('GET /health', () => {
  let app: INestApplication<App>;

  afterEach(async () => {
    await app?.close();
  });

  it('returns 200 when every dependency is up', async () => {
    app = await createApp({
      env,
      fetch: healthyFetch,
      query: vi.fn(async () => undefined),
    });

    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.body.status).toBe('ok');
    for (const name of ['supabase', 'gemini', 'upstash', 'pinecone', 'langfuse']) {
      expect(response.body.details[name].status).toBe('up');
    }
    expect(JSON.stringify(response.body)).not.toContain('db-password');
    expect(JSON.stringify(response.body)).not.toContain('upstash-token');
  });

  it('returns 503 when any required dependency is down', async () => {
    app = await createApp({
      env,
      fetch: healthyFetch,
      query: vi.fn(async () => {
        throw new Error(`connect failed for ${env.DATABASE_URL}`);
      }),
    });

    const response = await request(app.getHttpServer()).get('/health').expect(503);

    expect(response.body.status).toBe('error');
    expect(response.body.error.supabase.status).toBe('down');
    expect(response.body.details.gemini.status).toBe('up');
    expect(JSON.stringify(response.body)).not.toContain('db-password');
  });
});
