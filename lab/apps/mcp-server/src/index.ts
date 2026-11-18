import { createEdgeStore } from '@sai/shared-types';
import { loadEnv } from './load-env.js';
import { bullIndexQueue } from './queue/index-queue.js';
import { createDefaultDependencies, createMcpServer } from './server.js';

loadEnv();

const port = Number(process.env.MCP_PORT ?? 5001);
const queue = process.env.REDIS_URL ? bullIndexQueue(process.env.REDIS_URL) : null;
const server = createMcpServer(createDefaultDependencies(), createEdgeStore(process.env), queue);
server.listen(port, '0.0.0.0', () => {
  console.log(`MCP server listening on http://localhost:${port}/mcp`);
});
