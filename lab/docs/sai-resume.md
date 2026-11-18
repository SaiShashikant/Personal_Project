# Sai Shashikant

Sai Shashikant is D S N Shashikant, a Staff / Senior Full Stack + AI Systems Engineer.

Email: saishashikant4@gmail.com | Phone: +91 81097 10677  
Portfolio: https://saishashikant-2101e.web.app | LinkedIn: linkedin.com/in/shashikant987 | GitHub: github.com/SaiShashikant  

---

## Executive Summary

Senior / Staff AI Systems & Full Stack Engineer with proven production experience architecting autonomous agent workflows, enterprise distributed microservices, and high-density industrial systems. Specialist in stateful cyclic graph orchestration (LangGraph v1.2+, PostgresSaver, Human-in-the-Loop gates), multi-model LangChain architectures, Stateless Streamable HTTP MCP (2026-07-28 spec), hybrid retrieval (Pinecone + BM25 + BGE cross-encoder reranking), OpenTelemetry distributed tracing (Langfuse v4), and serverless scale-to-zero infrastructure (GCP Cloud Run, Terraform).

---

## Production Experience

### Staff / Senior Full Stack + AI Engineer — Kovaad Technologies Private Limited
*Oct 2020 – Present | Full-time | Delhi, India / Hybrid*  
*Product:* Ko-VaaD (Website: https://kovaad.ai | Web App: https://app.kovaad.ai) — An AI-powered communication and conversation training platform designed to help children with autism build real-world conversation skills.

- **Topic of Conversation (TOC) State Machine:** Architected and implemented `TopicOrchestrationService`, a clinical conversational engine managing time-gap session decay (`continue` < 15m, `verify_continuation` 15-45m, `fresh_greeting` > 45m), 5-way turn classification (`on_topic`, `expand`, `off_topic`, `new_topic`, `minimal`), interest playlist affinity scoring, and turn budget quotas for autistic learners.
- **LangChain Multi-Model Orchestration:** Engineered dynamic multi-provider routing across OpenAI (GPT-4o), Google (Gemini 2.5 Flash), Anthropic (Claude 3.5 Sonnet), and local models (Ollama) via `ModelManagerService`, standardizing token accounting across disparate provider metadata shapes (`usage_metadata` vs. `usage`).
- **Real-Time Speech & Audio Streaming:** Designed bidirectional WebSocket / Socket.IO streaming gateway (`transcription.gateway.ts`) with sub-200ms latency, pairing Google Cloud Speech STT with resilient OpenAI Whisper STT fallback.
- **Clinical Safety & Red-Flag Alert Engine:** Built real-time risk factor detection (`red-flag-alert.service.ts`) extracting child turn facts, triggering instant WebSocket alerts to coaches/therapists and emergency Mailgun dispatch to guardians.
- **Dual-Tier Memory & Retrieval:** Integrated Pinecone (`text-embedding-3-small`, 1536-dim) for multi-session dialogue recall synchronized with Firebase Firestore for structured trainee profiles and curriculum milestone logs.
- **Automated Clinical Reporting & Analytics:** Engineered multi-session progress analytics tracking trainee social response delays, generating polished clinical PDF reports using `pdfkit` and `svg-to-pdfkit`.
- **Microservices Mesh:** Deployed decoupled NestJS 11 + Fastify microservices (`chats`, `auth`, `members`, `payments`, `profile`, `users`, `emails`) on GCP Cloud Run with Docker and GitHub Actions CI/CD.

### Frontend Developer (Contract) — Vindago Innovations LLP (Project: SEG-PACE)
*Jan 2026 – Aug 2026 | Remote*  
*Product:* Enterprise manufacturing platform for procurement, sales pricing, and finance.

Sai mainly edited the frontend. He also made a little of the backend. He did not design the FastAPI service, the SAP ingestion pipelines, the schedulers, or the Azure setup.

- **Procurement screens:** Built cost-breakdown flows, raw-material purchase programs, price-premise workflows, approvals, versioning, and autosave for foreign exchange and raw-material rates.
- **Sales pricing screens:** Built the workspace for currency and material conversions and for master data across business units and customer-part links.
- **Finance screens:** Built profitability, financial accounting, and net-sales views, with Excel upload and download in both directions.
- **Frontend stack:** React, TypeScript, Vite, MUI, TanStack Query, Jotai, and CASL for role-based access on the screens.
- **Backend, a little:** Small changes next to those screens. Not ownership of the FastAPI service.

### Creative Systems & 3D Web Graphics Engineer — Personal Portfolio Platform (`Personal_Project`)
*Interactive 3D WebGL, Coordinate Geometry & Component Engineering*

- **3D Globe Projection & Optimization:** Architected interactive WebGL globe canvas in Next.js 16 (React 19) utilizing Three.js v0.186, `@react-three/fiber` v9, and `three-globe` v2 rendering real-time geo-coordinate arcs and altitude polygons.
- **Custom Shaders & Physics:** Built dynamic WebGL fragment shaders (`CanvasRevealEffect`), Framer Motion v13 spring physics (`BentoGrid`, `3d-pin`), and automated multi-format ATS resume compiler (`scripts/export-resume.mjs`).

---

## Flagship Systems Architecture

### Autonomous AI Systems Lab (`sai-ai-systems-lab`)
*Flagship Senior/Staff AI Systems Control Room & Portfolio*

- **LangGraph v1.2+ Cyclic Orchestration:** Engineered stateful cyclic supervisor (`StateGraph`, `Annotation.Root`) with PostgresSaver checkpointer ensuring 100% state recovery on server restart; implemented Human-in-the-Loop `interrupt()` approval gates for high-stakes tool actions (Intro Call booking).
- **Stateless Streamable HTTP MCP (2026-07-28 Spec):** Built zero-sticky-session MCP server over HTTP with SSE streaming, `Mcp-Method` routing, strict JSON Schema validation, and prompt injection sanitization.
- **Multi-Stage Hybrid RAG Engine:** Implemented AST markdown chunking, Pinecone dual-vector dense + BM25 sparse search ($\alpha = 0.5$), and `bge-reranker-v2-m3` cross-encoder pruning top-25 candidates down to top-5, slashing token bloat by 40%.
- **Edge Defense & Caching:** Upstash Redis token bucket rate limiting (100 req/min) paired with sub-80ms semantic vector caching for repeated queries at ₹0 token cost.
- **Distributed Observability:** Propagated W3C `traceparent` headers end-to-end across Next.js, NestJS, and MCP Server into Langfuse Cloud v4.
- **Automated CI Evals:** 50-case golden evaluation dataset scored via LLM-as-a-judge blocking pull requests if Faithfulness drops below 0.88.
- **Terraform IaC:** Declarative GCP Cloud Run scale-to-zero container deployment (`min-instances = 0`) with Secret Manager and billing alerts.

---

## Technical Skills Matrix

| Category | Concrete Technologies from Workspace Codebases |
| :--- | :--- |
| **Agentic AI & Orchestration** | LangGraph v1.2+, LangChain, StateGraph, PostgresSaver checkpointer, Human-in-the-Loop interrupt(), Topic of Conversation (TOC) State Engine |
| **Model Context Protocol (MCP)** | Stateless Streamable HTTP MCP (2026-07-28 Spec), Mcp-Method header routing, SSE event streams, JSON Schema validation, Cursor / Claude Desktop integration |
| **Retrieval & RAG** | Pinecone Vector DB, BM25 sparse lexical search, Hybrid search ($\alpha = 0.5$), AST markdown chunking, bge-reranker-v2-m3 cross-encoder |
| **Backend & Microservices** | NestJS (11 & 12), Fastify v5, Node.js, Express. A little FastAPI on SEG-PACE, not the service design |
| **Real-Time & Distributed** | Socket.IO, WebSockets, Server-Sent Events (SSE), Redis (ioredis, Upstash), Google Cloud Speech STT, OpenAI Whisper STT |
| **Frontend Engineering** | React 19, Next.js 16 (App Router), Vite 8, React Three Fiber, Three.js, TanStack Query v5, CASL RBAC, Material React Table v3, MUI v9, Recharts 3, Tailwind CSS v4, Jotai |
| **Databases & Storage** | PostgreSQL, Firebase Firestore, Supabase, Redis |
| **Data Pipelines & Ingestion** | PDFKit, svg-to-pdfkit for Kovaad progress reports. SEG-PACE finance screens upload and download Excel |
| **Observability & Testing** | OpenTelemetry, Langfuse v4, W3C traceparent, Vitest, Jest, Sentry, Microsoft Clarity |
| **Cloud, DevOps & Security** | GCP Cloud Run (scale-to-zero), Terraform IaC, Docker, Google Secret Manager, GitHub Actions CI/CD |

---

## Education

**B.Tech in Mechatronics Engineering** — CSVTU (CSIT), 2016–2020.
