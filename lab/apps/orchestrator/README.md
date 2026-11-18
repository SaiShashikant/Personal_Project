# Orchestrator API (`apps/orchestrator`)

The core execution and AI agent backend for `sai-ai-systems-lab`.

---

## 🏗️ Architecture Role

- **Framework:** NestJS v12 (ES Modules, TypeScript, Vitest)
- **Port:** `4000` (CORS enabled for `http://localhost:3000`)
- **Key Responsibilities:**
  1. **LangGraph v1.2+ StateGraph:** Multi-agent supervisor coordinating the Conversation Graph.
  2. **Durable Persistence (`PostgresSaver`):** Checkpoints conversation state into PostgreSQL after every node step.
  3. **Human-in-the-Loop (`interrupt()`):** Pauses execution on `book_intro_call` until an explicit resume command is received.
  4. **Real-Time Streaming:** Pushes typed SSE events (`CopilotStateStreamEvent` with `AgentNodeBadge`) to the Next.js frontend.
  5. **Health Probes:** `GET /health` endpoint monitoring live ping connectivity to PostgreSQL, Redis, Pinecone, and Gemini API.

---

## 🧪 Testing

```bash
# Run unit and integration tests with Vitest
pnpm --filter orchestrator test

# Watch mode
pnpm --filter orchestrator test:watch
```

---

## ⚡ Development

```bash
# Start in watch mode on port 4000
pnpm --filter orchestrator dev
```
