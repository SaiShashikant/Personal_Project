# Autonomous Enterprise Knowledge & Distributed AI Systems Lab

An autonomous enterprise AI systems control room and stateful multi-agent lab built on Next.js 16, NestJS, LangGraph v1.2+, TypeScript Stateless MCP (2026-07-28 Spec), Pinecone Hybrid RAG, and Langfuse OpenTelemetry.

---

## 🏛️ System Architecture

```
[ Next.js 16 App Router (React Three Fiber 3D Viewport + Copilot Drawer) ]
                               │
                               ▼ (SSE / REST / W3C Traceparent Header)
       [ Upstash Redis: Rate Limiting (15 req/hr) + Semantic Cache ]
                               │
                               ▼
        [ GCP Cloud Run: NestJS v12 AI Orchestrator API (Port 4000) ]
                               │
         ┌─────────────────────┼─────────────────────┐
         ▼                     ▼                     ▼
[ LangGraph v1.2+ ]   [ Stateless MCP Server ]   [ Pinecone Hybrid ]
  • StateGraph          • 2026-07-28 Spec          • Dense (768-dim)
  • PostgresSaver       • Mcp-Method Routing       • BM25 Sparse
  • interrupt() Gate    • Cursor IDE Discovery     • BGE Reranker
         │                     │                     │
         └─────────────────────┼─────────────────────┘
                               ▼
     [ Langfuse Cloud v4 / v5 OpenTelemetry Ingestion & CI Gates ]
```

---

## 🚀 The 5 Core Engineering Pillars

1. **Stateful Graph Orchestration (`apps/orchestrator`):**
   - Built with LangGraph v1.2+ `StateGraph` using typed state schemas (`Annotation.Root`) and message reducers.
   - Persistent `PostgresSaver` checkpointer ensuring 100% conversation state recovery across server restarts via `thread_id`.
   - Human-in-the-loop approval gate (`interrupt()`) pausing execution before sensitive external actions (e.g. booking calls).
   - Real-time typed SSE event streaming (`routing → retrieving → reranking → synthesizing`).

2. **Stateless Model Context Protocol (`apps/mcp-server`):**
   - Conforms strictly to the **2026-07-28 Stateless Streamable HTTP specification**.
   - Header-based routing (`Mcp-Method` / `Mcp-Name`) eliminating sticky sessions and enabling horizontal scaling on Cloud Run.
   - Exposes 3 production tools: `search_architecture_docs`, `get_system_benchmarks`, and `book_intro_call`.
   - Discoverable directly from Cursor IDE (`cursor.mcp.json`) and Claude Desktop.

3. **Multi-Stage Hybrid RAG Engine:**
   - Structure-aware chunking preserving Markdown AST hierarchy, tables, and code snippets.
   - Dual-vector retrieval: Google `text-embedding-004` (768-dim) + sparse lexical BM25 vectors on Pinecone (`dotproduct` metric).
   - Cross-encoder reranking via `bge-reranker-v2-m3`, pruning Top-25 candidate passages down to the Top-5 most relevant chunks.

4. **Full-Stack Observability & CI Quality Gates:**
   - End-to-end W3C `traceparent` context propagation across UI, API, LangGraph, and MCP into Langfuse Cloud.
   - Interactive "Glass-Box" UI drawer in Next.js displaying node execution durations (ms), reranker scores, token accounting, and cost.
   - 50-case golden evaluation dataset executed in GitHub Actions blocking PR merges if Faithfulness < 0.88.

5. **Edge Security, Cost Defense & IaC (`infra/terraform`):**
   - Upstash Redis per-IP token-bucket rate limiter (15 req/hr) and sub-80ms semantic cache hit for repeat queries.
   - Declarative Terraform IaC for GCP Cloud Run (`min-instances = 0`) keeping idle monthly spend at **₹0**.

---

## 📂 Repository Structure

```
sai-ai-systems-lab/
├── apps/
│   ├── web/               # Next.js 16 App Router + React Three Fiber 3D Scene (Port 3000)
│   ├── orchestrator/      # NestJS AI Orchestrator API + LangGraph v1.2+ Engine (Port 4000)
│   └── mcp-server/        # 2026-07-28 Stateless Streamable HTTP MCP Server (Port 5001)
├── packages/
│   ├── shared-types/      # Cross-service TypeScript contracts & stream events
│   ├── rag-engine/        # Shared Hybrid RAG pipeline (Dense + BM25 + BGE Reranker)
│   ├── observability/     # Langfuse v4 OpenTelemetry SDK & W3C trace propagation
│   └── evals/             # 50-case golden dataset & LLM-as-a-judge CI gates
├── docs/                  # In-depth system architecture & engineering specifications
│   ├── architecture-systems-lab.md  # Systems Lab Control Room Deep-Dive
│   ├── architecture-kovaad.md       # Kovaad Enterprise RAG Architecture
│   ├── architecture-seg-pace.md     # SEG-PACE Platform Architecture
│   ├── whiteboard-walkthrough.md    # 5 Whiteboard System Design Scenarios
│   └── sai-resume.md                # Verified engineering credentials & work history
├── infra/
│   └── terraform/         # GCP Cloud Run, Secret Manager, Redis & billing alerts IaC
└── PROJECT_REQUIREMENTS.md # Formal Tier-1 Tech System Requirements Specification (SRS/PRD)
```

---

## 📖 System Architecture Specifications

- 📘 [**Control Room Architecture**](docs/architecture-systems-lab.md): LangGraph stateful machine, Stateless MCP server, PostgresSaver, and streaming architecture.
- 📘 [**Kovaad Enterprise RAG**](docs/architecture-kovaad.md): Multi-tenant RAG, BM25 keyword matching, cross-encoder reranker, and Kong API Gateway.
- 📘 [**SEG-PACE Industrial Platform**](docs/architecture-seg-pace.md): Manufacturing telemetry pipelines, TimescaleDB, Azure AD SSO & RBAC, and Cloud Run scale-to-zero.
- 📘 [**System Design Whiteboards**](docs/whiteboard-walkthrough.md): 5 timed whiteboard scenarios covering supervisor routing, interrupts, stateless MCP, and retrieval failures.
- 📘 [**System Requirements Specification (SRS/PRD)**](PROJECT_REQUIREMENTS.md): Formal RFC 2119 requirements, latency SLAs, and acceptance gates.

---

## ⚡ Quickstart

### Prerequisites
- Node.js `v20+` or `v22 LTS`
- `pnpm v10+`

### 1. Install Dependencies
```bash
pnpm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Populate GEMINI_API_KEY, DATABASE_URL, UPSTASH_REDIS_REST_URL, PINECONE_API_KEY, LANGFUSE_PUBLIC_KEY
```

### 3. Build All Workspace Packages
```bash
pnpm build
```

### 4. Run Development Services
```bash
# Start Next.js frontend (localhost:3000) and NestJS orchestrator (localhost:4000)
pnpm dev
```

### 5. Ingest Documentation Suite into Pinecone
```bash
pnpm --filter mcp-server exec tsx src/ingest.ts
```

---

## 🔌 Connecting to Cursor IDE via MCP

Add this configuration to your Cursor IDE settings (`~/.cursor/mcp.json` or project `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "sai-ai-systems-lab": {
      "url": "http://localhost:5001/mcp",
      "headers": {
        "Content-Type": "application/json"
      }
    }
  }
}
```
Exposed tools callable from Cursor:
1. `search_architecture_docs`
2. `get_system_benchmarks`
3. `book_intro_call`

