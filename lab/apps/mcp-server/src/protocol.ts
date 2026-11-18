import { randomBytes } from 'node:crypto';
import { injectionMarker, validateArguments, type ToolSchema } from './schema.js';

export interface SearchResult {
  reranker: string;
  passages: { text: string; citation: string; score: number }[];
}

export interface MeasuredBenchmarks {
  retriever: 'local-hybrid';
  recallAt5: number;
  denseOnlyRecallAt5: number;
  queries: number;
  hits: number;
}

export interface BenchmarkReport {
  measured: MeasuredBenchmarks | null;
  targets: { name: string; value: number }[];
}

export interface BookingRequest {
  summary: string;
  threadId?: string;
  resume?: boolean;
}

export interface BookingResult {
  threadId: string;
  status: string;
  message: string;
}

export interface McpDependencies {
  search: (query: string) => Promise<SearchResult>;
  benchmarks: () => BenchmarkReport;
  bookIntroCall: (input: BookingRequest) => Promise<BookingResult>;
}

export interface McpHttpRequest {
  headers: Record<string, string | undefined>;
  body: unknown;
}

export interface McpHttpResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

const stringProperty = { type: 'string' as const, minLength: 1 };
const searchSchema: ToolSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  required: ['query'],
  properties: { query: stringProperty },
};
const benchmarkSchema: ToolSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  properties: {},
};
const bookingSchema: ToolSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  additionalProperties: false,
  required: ['summary'],
  properties: { summary: stringProperty, threadId: stringProperty, resume: { type: 'boolean' } },
};

const tools = [
  {
    name: 'search_architecture_docs',
    description: 'Retrieve architecture notes with dense and sparse search, then rerank the top passages.',
    inputSchema: searchSchema,
  },
  {
    name: 'get_system_benchmarks',
    description: 'Return latency targets and the measured local-hybrid Recall@5 against exact-keyword queries.',
    inputSchema: benchmarkSchema,
  },
  {
    name: 'book_intro_call',
    description: 'Pause an intro-call booking until the same thread is resumed with true.',
    inputSchema: bookingSchema,
  },
];

export async function handleMcpRequest(request: McpHttpRequest, deps: McpDependencies): Promise<McpHttpResponse> {
  const headers = Object.fromEntries(Object.entries(request.headers).map(([key, value]) => [key.toLowerCase(), value]));
  const body = typeof request.body === 'object' && request.body !== null ? (request.body as Record<string, unknown>) : {};
  const jsonRpc = body.jsonrpc === '2.0';
  const method = headers['mcp-method'] ?? (typeof body.method === 'string' ? body.method : '');
  const id = 'id' in body ? body.id : null;

  const finish = (response: McpHttpResponse): McpHttpResponse => {
    const child = childTraceparent(headers.traceparent);
    if (child) {
      response.headers.traceparent = child;
    }
    return response;
  };

  if (!method) {
    return finish(reply(jsonRpc, id, 400, { message: 'Mcp-Method is required' }));
  }
  if (method === 'notifications/initialized') {
    return finish({ status: 202, headers: {}, body: null });
  }
  if (method === 'ping') {
    return finish(reply(jsonRpc, id, 200, {}));
  }
  if (method === 'initialize') {
    return finish(reply(jsonRpc, id, 200, {
      protocolVersion: '2026-07-28',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'sai-ai-systems-lab', version: '0.0.1' },
    }));
  }
  if (method === 'tools/list') {
    return finish(reply(jsonRpc, id, 200, { tools }));
  }
  if (method !== 'tools/call') {
    return finish(reply(jsonRpc, id, 400, { message: `Unknown MCP method ${method}` }));
  }

  const params = typeof body.params === 'object' && body.params !== null ? (body.params as Record<string, unknown>) : {};
  const name = headers['mcp-name'] ?? (typeof params.name === 'string' ? params.name : typeof body.name === 'string' ? body.name : '');
  const args = objectOf(body.arguments ?? params.arguments);
  const tool = tools.find((candidate) => candidate.name === name);
  if (!tool) {
    return finish(reply(jsonRpc, id, 400, { message: `Unknown tool ${name}` }));
  }
  const validation = validateArguments(tool.inputSchema, args) ?? injectionMarker(args);
  if (validation) {
    return finish(reply(jsonRpc, id, 400, { message: validation }));
  }

  if (name === 'search_architecture_docs') {
    const result = await deps.search(String(args.query));
    return finish(reply(jsonRpc, id, 200, {
      content: [{ type: 'text', text: formatPassages(result) }],
      ...result,
    }));
  }
  if (name === 'get_system_benchmarks') {
    return finish(reply(jsonRpc, id, 200, deps.benchmarks()));
  }

  const booking: BookingRequest = { summary: String(args.summary) };
  if (typeof args.threadId === 'string') {
    booking.threadId = args.threadId;
  }
  if (typeof args.resume === 'boolean') {
    booking.resume = args.resume;
  }
  const result = await deps.bookIntroCall(booking);
  return finish(reply(jsonRpc, id, 200, {
    content: [{ type: 'text', text: result.message }],
    ...result,
  }));
}

function childTraceparent(header: string | undefined): string | null {
  const match = header?.trim().match(/^00-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/i);
  if (!match?.[1]) {
    return null;
  }
  return `00-${match[1].toLowerCase()}-${randomBytes(8).toString('hex')}-01`;
}

function formatPassages(result: SearchResult): string {
  if (result.passages.length === 0) {
    return 'No matching architecture passages.';
  }
  return result.passages
    .map((passage) => `${passage.text}\n\nSource: ${passage.citation}`)
    .join('\n\n');
}

function objectOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function reply(jsonRpc: boolean, id: unknown, status: number, result: object): McpHttpResponse {
  const message = 'message' in result && typeof result.message === 'string' ? result.message : 'Request failed';
  if (!jsonRpc) {
    return {
      status,
      headers: { 'content-type': 'application/json' },
      body: status === 200 ? result : { error: { message } },
    };
  }
  return {
    status,
    headers: { 'content-type': 'application/json' },
    body:
      status === 200
        ? { jsonrpc: '2.0', id, result }
        : { jsonrpc: '2.0', id, error: { code: -32602, message } },
  };
}
