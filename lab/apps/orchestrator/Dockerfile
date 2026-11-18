FROM node:24-bookworm-slim

WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

COPY . .
RUN pnpm install --frozen-lockfile --filter orchestrator...
RUN pnpm --filter orchestrator build

WORKDIR /app/apps/orchestrator
ENV PORT=4000
EXPOSE 4000
CMD ["node", "dist/main.js"]
