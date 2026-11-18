export interface ProbeEnv {
  DATABASE_URL?: string;
  GEMINI_API_KEY?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  PINECONE_API_KEY?: string;
  PINECONE_INDEX_NAME?: string;
  LANGFUSE_PUBLIC_KEY?: string;
  LANGFUSE_SECRET_KEY?: string;
  LANGFUSE_BASE_URL?: string;
  LANGFUSE_BASEURL?: string;
}

export interface ProbePorts {
  env: ProbeEnv;
  fetch: typeof fetch;
  query: (connectionString: string, sql: string) => Promise<void>;
}

const REQUIRED_GEMINI_MODEL = 'gemini-3.8-flash';
const REQUIRED_DENSE_DIMENSION = 768;
const REQUIRED_DENSE_METRIC = 'dotproduct';

export async function checkSupabase(ports: ProbePorts): Promise<{ message: string }> {
  const connectionString = required(ports.env, 'DATABASE_URL');
  try {
    await ports.query(connectionString, 'SELECT 1');
  } catch (error) {
    throw new Error(scrub(ports.env, `Supabase check failed: ${messageOf(error)}`));
  }
  return { message: 'select 1' };
}

export async function checkGemini(ports: ProbePorts): Promise<{ model: string }> {
  const apiKey = required(ports.env, 'GEMINI_API_KEY');
  const url = new URL('https://generativelanguage.googleapis.com/v1beta/models');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('pageSize', '100');
  const response = await ports.fetch(url, { signal: AbortSignal.timeout(10_000) });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(scrub(ports.env, `Gemini model list failed with HTTP ${response.status}`));
  }
  const models = Array.isArray(body.models) ? body.models : [];
  const found = models.some(
    (model) =>
      typeof model === 'object' &&
      model !== null &&
      'name' in model &&
      String(model.name).includes(REQUIRED_GEMINI_MODEL),
  );
  if (!found) {
    throw new Error(`Gemini model ${REQUIRED_GEMINI_MODEL} is not available`);
  }
  return { model: REQUIRED_GEMINI_MODEL };
}

export async function checkUpstash(ports: ProbePorts): Promise<{ result: string }> {
  const baseUrl = required(ports.env, 'UPSTASH_REDIS_REST_URL').replace(/\/$/, '');
  const token = required(ports.env, 'UPSTASH_REDIS_REST_TOKEN');
  const response = await ports.fetch(`${baseUrl}/ping`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const body = await readJson(response);
  if (!response.ok || body.result !== 'PONG') {
    throw new Error(scrub(ports.env, `Upstash ping failed with HTTP ${response.status}`));
  }
  return { result: 'PONG' };
}

export async function checkPinecone(ports: ProbePorts): Promise<{
  index: string;
  dimension: number;
  metric: string;
  sparse: boolean;
}> {
  const apiKey = required(ports.env, 'PINECONE_API_KEY');
  const index = ports.env.PINECONE_INDEX_NAME || 'portfolio-hybrid';
  const response = await ports.fetch(`https://api.pinecone.io/indexes/${encodeURIComponent(index)}`, {
    headers: {
      'Api-Key': apiKey,
      'X-Pinecone-Api-Version': '2026-07',
    },
    signal: AbortSignal.timeout(10_000),
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(scrub(ports.env, `Pinecone describe failed with HTTP ${response.status}`));
  }
  const fields = objectOf(objectOf(body.schema).fields);
  const dense = objectOf(fields._values);
  const sparse = objectOf(fields._sparse_values);
  const status = objectOf(body.status);
  const ready = status.ready === true || status.state === 'Ready';
  if (
    !ready ||
    dense.dimension !== REQUIRED_DENSE_DIMENSION ||
    dense.metric !== REQUIRED_DENSE_METRIC ||
    sparse.type !== 'sparse_vector'
  ) {
    throw new Error(
      `Pinecone dense vector is ${String(dense.dimension)}/${String(dense.metric)}; expected ${REQUIRED_DENSE_DIMENSION}/${REQUIRED_DENSE_METRIC} with a sparse field`,
    );
  }
  return {
    index,
    dimension: REQUIRED_DENSE_DIMENSION,
    metric: REQUIRED_DENSE_METRIC,
    sparse: true,
  };
}

export async function checkLangfuse(ports: ProbePorts): Promise<{ project: string }> {
  const publicKey = required(ports.env, 'LANGFUSE_PUBLIC_KEY');
  const secretKey = required(ports.env, 'LANGFUSE_SECRET_KEY');
  const base = (ports.env.LANGFUSE_BASE_URL || ports.env.LANGFUSE_BASEURL || '').replace(/\/$/, '');
  if (!base) {
    throw new Error('LANGFUSE_BASE_URL is not set');
  }
  const token = Buffer.from(`${publicKey}:${secretKey}`).toString('base64');
  const response = await ports.fetch(`${base}/api/public/projects`, {
    headers: { authorization: `Basic ${token}` },
    signal: AbortSignal.timeout(10_000),
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(scrub(ports.env, `Langfuse rejected the key pair with HTTP ${response.status}`));
  }
  const data = Array.isArray(body.data) ? body.data : [];
  const first = data[0];
  const project =
    typeof first === 'object' && first !== null && 'name' in first ? String(first.name) : 'unknown';
  return { project };
}

export async function queryPostgres(connectionString: string, sql: string): Promise<void> {
  const { default: pg } = await import('pg');
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 8_000,
  });
  try {
    await client.connect();
    await client.query(sql);
  } finally {
    await client.end().catch(() => undefined);
  }
}

function required(env: ProbeEnv, key: keyof ProbeEnv): string {
  const value = env[key];
  if (!value) {
    throw new Error(`${key} is not set`);
  }
  return value;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'unknown failure';
}

function scrub(env: ProbeEnv, message: string): string {
  let out = message;
  for (const value of Object.values(env)) {
    if (value && value.length > 3) {
      out = out.split(value).join('[redacted]');
    }
  }
  return out.replace(/postgresql:\/\/[^@\s]+@/g, 'postgresql://[redacted]@').slice(0, 240);
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => ({}));
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

function objectOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}
