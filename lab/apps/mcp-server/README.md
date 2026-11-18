# Stateless MCP Server (`apps/mcp-server`)

Stateless Streamable HTTP Model Context Protocol (MCP) server adhering to the **2026-07-28 specification**.

---

## 🏗️ Architecture Role

- **Specification:** 2026-07-28 Stateless Streamable HTTP MCP Spec
- **Port:** `5001`
- **Key Responsibilities:**
  1. **Stateless HTTP Ingress:** Routes requests via `Mcp-Method` and `Mcp-Name` headers without session IDs (`Mcp-Session-Id`) or sticky load balancer sessions.
  2. **JSON-RPC Compatibility:** Accepts standard JSON-RPC 2.0 payloads from Cursor IDE and Claude Desktop.
  3. **Security & Input Sanitization:** Zod schema validation and prompt-injection defense checking tool arguments before execution.
  4. **Production Tools Exposed:**
     - `search_architecture_docs`: Hybrid retrieval (Dense + BM25) over project specifications.
     - `get_system_benchmarks`: Verified latency, Recall@5, and cache hit metrics.
     - `book_intro_call`: Interactive meeting scheduling workflow.
  5. **Hybrid RAG Ingestion:** Ingestion script (`src/ingest.ts`) indexing Markdown documentation into Pinecone.

---

## ⚡ Development & Ingestion

```bash
# Run tests
pnpm --filter mcp-server test

# Build
pnpm --filter mcp-server build

# Ingest all docs into Pinecone
pnpm --filter mcp-server exec tsx src/ingest.ts
```

