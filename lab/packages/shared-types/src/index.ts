/**
 * Shared Type Definitions across apps/orchestrator, apps/web, and apps/mcp-server
 */

export type Role = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  timestamp: string;
}

export type AgentNodeBadge = 
  | 'idle'
  | 'routing'
  | 'retrieving'
  | 'reranking'
  | 'synthesizing'
  | 'interrupted'
  | 'completed';

export interface Scene3DAction {
  targetNodeId: string;
  action: 'focus' | 'highlight' | 'reset';
  metadata?: Record<string, unknown>;
}

export interface TurnSpan {
  name: string;
  durationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
}

export interface TurnTrace {
  traceId: string;
  traceparent: string;
  durationMs: number;
  spans: TurnSpan[];
  langfuseUrl: string | null;
}

export const RATE_LIMIT = 15;
export const RATE_LIMIT_ENABLED = false;
export const RATE_WINDOW_MS = 60 * 60 * 1000;
export const SEMANTIC_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export interface TokenBucket {
  tokens: number;
  updatedAt: number;
}

export interface KeyValueStore {
  now(): number;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlMs: number): Promise<void>;
}

export class MemoryStore implements KeyValueStore {
  private readonly values = new Map<string, { value: string; expiresAt: number }>();
  now: () => number = () => Date.now();

  async get(key: string): Promise<string | null> {
    const entry = this.values.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt <= this.now()) {
      this.values.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlMs: number): Promise<void> {
    this.values.set(key, { value, expiresAt: this.now() + ttlMs });
  }
}

export function takeToken(bucket: TokenBucket | null, now: number): { allowed: boolean; next: TokenBucket } {
  const current = bucket ?? { tokens: RATE_LIMIT, updatedAt: now };
  const elapsed = Math.max(0, now - current.updatedAt);
  const refilled = Math.min(RATE_LIMIT, current.tokens + (elapsed * RATE_LIMIT) / RATE_WINDOW_MS);
  if (refilled < 1) {
    return { allowed: false, next: { tokens: refilled, updatedAt: now } };
  }
  return { allowed: true, next: { tokens: refilled - 1, updatedAt: now } };
}

export async function consumeRateLimit(
  store: KeyValueStore,
  ip: string,
  now = store.now(),
): Promise<{ allowed: boolean; remaining: number }> {
  const key = `ratelimit:${ip}`;
  const raw = await store.get(key);
  const bucket = raw ? (JSON.parse(raw) as TokenBucket) : null;
  const decision = takeToken(bucket, now);
  await store.set(key, JSON.stringify(decision.next), RATE_WINDOW_MS);
  return { allowed: decision.allowed, remaining: Math.floor(decision.next.tokens) };
}

export function semanticCacheKey(query: string): string {
  const normalized = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `semcache:v3:${normalized}`;
}

export async function readSemanticCache<T>(store: KeyValueStore, query: string): Promise<T | null> {
  const raw = await store.get(semanticCacheKey(query));
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function writeSemanticCache<T>(
  store: KeyValueStore,
  query: string,
  value: T,
  ttlMs = SEMANTIC_CACHE_TTL_MS,
): Promise<void> {
  await store.set(semanticCacheKey(query), JSON.stringify(value), ttlMs);
}

export function upstashStore(
  env: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string },
  fetchImpl: typeof fetch = fetch,
): KeyValueStore | null {
  const base = env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '');
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!base || !token) {
    return null;
  }
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  return {
    now: () => Date.now(),
    async get(key: string) {
      const response = await fetchImpl(base, {
        method: 'POST',
        headers,
        body: JSON.stringify(['GET', key]),
      });
      const body = (await response.json()) as { result?: string | null };
      return body.result ?? null;
    },
    async set(key: string, value: string, ttlMs: number) {
      const seconds = Math.max(1, Math.ceil(ttlMs / 1000));
      await fetchImpl(base, {
        method: 'POST',
        headers,
        body: JSON.stringify(['SET', key, value, 'EX', seconds]),
      });
    },
  };
}

export function createEdgeStore(
  env: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string },
  fetchImpl: typeof fetch = fetch,
): KeyValueStore {
  return upstashStore(env, fetchImpl) ?? new MemoryStore();
}

export interface RetrievalPassage {
  citation: string;
  text: string;
  score: number;
}

export interface CopilotStateStreamEvent {
  threadId: string;
  badge: AgentNodeBadge;
  message?: string;
  sceneAction?: Scene3DAction;
  passages?: RetrievalPassage[];
  reranker?: string;
  timestamp: string;
  trace?: TurnTrace;
}

