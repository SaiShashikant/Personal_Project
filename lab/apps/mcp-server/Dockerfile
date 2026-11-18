FROM node:24-bookworm-slim

WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

COPY . .
RUN pnpm install --frozen-lockfile --filter mcp-server...
RUN pnpm --filter mcp-server build

WORKDIR /app/apps/mcp-server
ENV MCP_PORT=5001
EXPOSE 5001
CMD ["node", "dist/index.js"]
