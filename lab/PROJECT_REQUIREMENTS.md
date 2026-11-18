# SYSTEM REQUIREMENTS SPECIFICATION (SRS) & PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Project Identifier:** `AI-SYS-LAB-2027`  
**Document Reference:** `SRS-PRD-v1.0.0-PROD`  
**Project Name:** Autonomous Enterprise Knowledge & Distributed AI Systems Lab  
**Repository:** `sai-ai-systems-lab`  
**Classification:** Enterprise Engineering Specification  
**Target Window:** Q4 2026 – Q1 2027 (Execution: Nov 16, 2026 – Jan 10, 2027)  
**Target Engineering Standard:** Senior / Staff AI Systems Engineering Specification

---

## 1. Document Control & Governance

### 1.1 Revision History
| Version | Date | Author / Owner | Status | Change Description |
| :--- | :--- | :--- | :--- | :--- |
| `0.1.0-DRAFT` | 2026-11-10 | Sai Shashikant | Draft | Initial technical outline & roadmap |
| `0.9.0-RC` | 2026-11-12 | Architecture Team | Review | Monorepo scaffold & baseline service topology |
| `1.0.0-FINAL` | 2026-11-12 | Principal Systems Architect | Approved | Formal Enterprise PRD / SRS release |

### 1.2 Document Purpose
This specification establishes the formal product, architectural, operational, and non-functional requirements for the design, implementation, evaluation, and cloud deployment of the **Autonomous Enterprise Knowledge & Distributed AI Systems Lab**. 

This document serves as the binding technical contract between product vision, software engineering, cloud infrastructure, and candidate assessment benchmarks.

### 1.3 Terminology & Conformance Standards
The key words **"MUST"**, **"MUST NOT"**, **"REQUIRED"**, **"SHALL"**, **"SHALL NOT"**, **"SHOULD"**, **"SHOULD NOT"**, **"RECOMMENDED"**, **"MAY"**, and **"OPTIONAL"** in this document are to be interpreted as described in [RFC 2119](https://www.ietf.org/rfc/rfc2119.txt).

---

## 2. Project Overview — What I Am Doing & Why

### 2.1 The 60-Second Explanation (How to Explain This Project)
> *"Instead of building another static portfolio or a toy chatbot that calls an API wrapper, I am building **`sai-ai-systems-lab`**: an Autonomous Enterprise Knowledge & Distributed AI Systems Lab. 
> 
> It transforms my portfolio into an interactive engineering control room where visitors can talk to a stateful LangGraph agent that controls a 3D architecture scene, inspect live OpenTelemetry flamegraphs and token costs in a 'Glass-Box' drawer, and connect to a public Stateless MCP server directly from Cursor IDE. 
> 
> I built this to master and prove the five architectural pillars of production AI engineering: stateful graph persistence with crash recovery, standardized tool protocols, hybrid retrieval precision, end-to-end observability with automated CI eval gates, and cost-aware serverless infrastructure that scales to zero."*

### 2.2 What I Am Doing (System Architecture & User Experience)
When a visitor (recruiter, engineering lead, or Staff Architect) visits the platform, they interact with four synchronized layers:
1. **The Front Door (Next.js 16 + React Three Fiber 3D Viewport):**
   - An interactive 3D visualization of past production architectures (Ko-VaaD at kovaad.ai, SEG-PACE platform).
   - An AI Copilot docked beside the canvas. As the user asks architectural questions, the agent streams live progress badges (`Routing → Retrieving → Reranking → Synthesizing`) and rotates/highlights the corresponding 3D node in real time.
2. **The "Glass-Box" Telemetry Drawer (Live Observability):**
   - A drawer under every response that lets technical interviewers inspect the agent's internal execution: exact node durations (ms), retrieved source chunks, reranker scores, token count, USD/INR cost, and a direct link to the Langfuse trace.
3. **The Public Stateless MCP Endpoint (IDE Tool Discovery):**
   - A live, public endpoint (`/api/mcp` or `mcp.yourdomain.com`) adhering to the 2026-07-28 Stateless Streamable HTTP spec. An interviewer can paste this URL into Cursor IDE or Claude Desktop during an interview and run tools (`search_architecture_docs`, `get_system_benchmarks`, `book_intro_call`) directly from their editor.
4. **The Automated Quality Gate (CI/CD Pipeline):**
   - An automated 50-case evaluation suite in GitHub Actions that tests every Pull Request against LLM-as-a-judge metrics, blocking deployment if response faithfulness drops below 88%.

### 2.3 Why I Am Doing It (The 5 Core Engineering Shifts)
This project is engineered to bridge the gap between building toy prototypes and operating mission-critical AI systems:

| Traditional / Toy AI Approach | Enterprise Engineering Approach in This Project | Why This Shift Matters |
| :--- | :--- | :--- |
| **Stateless Chatbot Loop:** Uses basic linear prompt chains; forgets state on server restart; gets stuck in infinite loops. | **Stateful Cyclic Graph (LangGraph v1.2+):** Typed state machine (`Annotation.Root`) with `PostgresSaver` checkpointing and `interrupt()` human-approval gates. | Guarantees 100% crash recovery and safety before executing external mutations or bookings. |
| **Custom One-Off Tool Functions:** Hardcoded tool scripts that cannot be discovered or reused by external clients. | **Stateless MCP Server (2026-07-28 Spec):** Standardized Model Context Protocol over stateless HTTP with `Mcp-Method` / `Mcp-Name` headers. | Eliminates sticky sessions, scales horizontally on Cloud Run, and lets interviewers test tools inside Cursor IDE. |
| **Naive Dense Vector Search:** Relies only on cosine distance embeddings; fails on exact project codes, error messages, and part numbers. | **Hybrid Retrieval (Dense + BM25 Sparse) + BGE Cross-Encoder Reranker:** Top-25 candidates retrieved in parallel and pruned down to Top-5. | Lifts retrieval Recall@5 from ~70% to >90% while cutting prompt token payload by ~35%. |
| **"Vibe-Based" Prompt Testing:** Hoping prompts work well; zero visibility into latency bottlenecks or hallucinations. | **Langfuse v4 OpenTelemetry + CI Eval Gates:** Full W3C distributed tracing + 50-case golden dataset running in GitHub Actions. | Prevents silent regressions; blocks code deploys automatically if faithfulness score drops below 0.88. |
| **Fragile / Expensive Servers:** Always-on VMs or unmetered edge routes vulnerable to traffic spikes and surprise bills. | **Cost-Aware Serverless Architecture:** Upstash Redis rate limiting (15 req/hr), sub-80ms semantic cache, and GCP Cloud Run (`min=0`). | Runs 24/7 on public cloud with bulletproof DDoS protection for **₹0 to ₹350/month ($0–$4 USD)**. |

### 2.4 Strategic Objectives & Measurable OKRs
- **Objective 1 (Technical Rigor & Verifiable Proof-of-Work):**
  - *KR 1.1:* Zero unhandled server crashes during live demos via 100% thread persistence in PostgreSQL.
  - *KR 1.2:* Live inspection of OpenTelemetry distributed traces with p95 end-to-end response times visible on every interaction.
  - *KR 1.3:* Publicly discoverable MCP endpoint callable directly from Cursor IDE / Claude Desktop by third-party interviewers.
- **Objective 2 (Operational Cost Governance):**
  - *KR 2.1:* Total recurring operational cost constrained to **₹0 – ₹350 / month ($0–$4 USD)** via strict serverless scale-to-zero architecture and cache offloading.
  - *KR 2.2:* 100% of repeated semantic queries served in < 80ms from Redis cache at ₹0 LLM token cost.

---

## 3. Scope of Work (SOW) & System Boundaries

### 3.1 In-Scope Deliverables (The 5 Technical Pillars)
1. **Pillar 1: Stateful Multi-Agent Orchestration (Backend):**
   - LangGraph v1.2+ `StateGraph` supervisor with typed reducers (`messagesStateReducer`).
   - Specialist worker nodes: Architecture RAG Worker, 3D Scene Controller, Ops Worker.
   - Persistent `PostgresSaver` checkpointer for thread persistence across crashes.
   - Human-in-the-loop `interrupt()` gate for booking/mutation confirmation.
   - SSE/WebSocket streaming pushing typed node badges to the UI.
2. **Pillar 2: Stateless MCP Tool Protocol:**
   - Standalone TypeScript MCP server adhering to the 2026-07-28 Stateless Streamable HTTP spec.
   - Header-based routing (`Mcp-Method`, `Mcp-Name`) with JSON Schema Draft 2020-12 validation.
   - 3 production tools: `search_architecture_docs`, `get_system_benchmarks`, `book_intro_call`.
   - Verified live interoperability with Cursor IDE and Claude Desktop.
3. **Pillar 3: Multi-Stage Hybrid Retrieval Engine:**
   - Structure-aware chunking preserving Markdown AST headers, tables, and code snippets.
   - Parallel dense embedding (`text-embedding-004`) + sparse lexical vectors (BM25) on Pinecone (`dotproduct` metric).
   - Cross-encoder reranking (`bge-reranker-v2-m3`) refining top-25 chunks down to top-5.
   - Grounded citations linking answers directly to source project documentation.
4. **Pillar 4: Observability, Tracing & CI Quality Gates:**
   - End-to-end W3C `traceparent` context propagation across UI, API, LangGraph, and MCP into Langfuse Cloud.
   - Real-time "Glass-Box" UI drawer in Next.js showing latency (ms), token accounting, and cost per node.
   - 50-case golden evaluation dataset checking faithfulness and answer relevance.
   - Automated GitHub Actions CI gate blocking PR merges if faithfulness < 0.88.
5. **Pillar 5: Distributed Infrastructure, Edge Defense & IaC:**
   - Upstash Redis token-bucket rate limiting (15 req/hr per IP) returning HTTP 429 upon breach.
   - Sub-80ms Redis semantic query cache for repeat queries.
   - BullMQ async queue for heavy document indexing and background agent runs.
   - Modular Terraform IaC provisioning GCP Cloud Run (`min-instances = 0`), Secret Manager, and ₹400 billing alerts.

### 3.2 Out-of-Scope (Explicit Non-Goals & Rationale)
To ensure the 8-week delivery timeline is protected and eliminate distractions, the following are strictly out-of-scope:
- **No Custom LLM Weight Pre-training or Fine-Tuning:** Fine-tuning base LLM weights requires expensive GPU clusters and does not solve dynamic knowledge retrieval. In-context hybrid RAG and deterministic graphs solve information accuracy with lower cost and higher maintainability.
- **No Greenfield WebGL Physics / Shader Reinvention:** Developing custom GLSL shaders from scratch burns 3+ weeks without demonstrating distributed systems depth. We link existing React Three Fiber components to agent stream events.
- **No Complex Multi-Tenant SaaS Billing / Payment Gateways:** Implementing Stripe/Razorpay payment flows adds generic CRUD without testing AI systems architecture.
- **No Native Mobile Client (iOS / Android):** The web-first responsive Next.js application fulfills 100% of desktop recruiter and mobile interviewer access patterns.

### 3.3 System Boundaries

```
[External World] 
    │
    ├──► Technical Recruiters & Visitors (Next.js 16 Web UI on Vercel)
    └──► External AI Clients (Cursor IDE / Claude via Stateless MCP HTTP)
           │
═══════════╪═══════════════════════════════════════════════════════════════
[SYSTEM BOUNDARY: sai-ai-systems-lab]
           │
           ▼
     [Ingress & Security: Upstash Redis Rate Limiter (15 req/hr)]
           │
           ▼
     [Orchestrator Backend: NestJS on GCP Cloud Run]
           ├──► [LangGraph StateGraph Engine]
           │         │
           │         ├──► [Persistence: Supabase/Neon PostgreSQL (PostgresSaver)]
           │         ├──► [Hybrid RAG: Pinecone + BGE Reranker]
           │         └──► [Human Gate: interrupt() approval]
           │
           └──► [Stateless MCP Server (2026-07-28 Spec)]
                     │
═══════════╪═══════════════════════════════════════════════════════════════
[External Cloud Services]
           │
           ├──► Google AI Studio (gemini-2.5-flash & text-embedding-004)
           └──► Langfuse Cloud (Distributed Trace Ingestion & Evals)
```

---

## 4. User Personas & System Actors

| Actor ID | Persona Role | Description & Primary Goal |
| :--- | :--- | :--- |
| **ACT-01** | **Technical Recruiter** | High-level evaluator screening for demonstrated competencies, verified skills, and clean contact/intro scheduling. |
| **ACT-02** | **Hiring Manager / Staff Architect** | Deep technical evaluator examining architecture trade-offs, code hygiene, latency profiles, evaluation rigor, and failure recovery. |
| **ACT-03** | **External AI Client (Cursor / Claude)** | Automated IDE agent connecting to the public MCP server to query technical specs and system benchmarks. |
| **ACT-04** | **System Administrator / Candidate** | Developer operating the platform, monitoring Langfuse dashboards, maintaining data ingestion, and managing cloud infrastructure. |

---

## 5. Functional Requirements (FR)

### Module 1: Orchestration & Stateful Agent Graph (Backend)
- **FR-1.1: State Machine Modeling**  
  The system **SHALL** model all agent operations as a directed acyclic or cyclic state machine using LangGraph v1.2+ `StateGraph`. The system **MUST NOT** use deprecated linear abstractions (e.g., `AgentExecutor`, `create_react_agent`).
- **FR-1.2: Typed State Reducers**  
  The system **SHALL** define a strongly-typed state schema (`Annotation.Root`) wherein conversation messages use appending reducers (`messagesStateReducer`) to prevent loss of multi-turn conversational context.
- **FR-1.3: Durable State Checkpointing**  
  The backend **SHALL** persist graph state after every node execution using `PostgresSaver` backed by PostgreSQL. The system **MUST** guarantee 100% conversational state recovery across server restarts, container redeployments, or client network drops using a persistent `thread_id`.
- **FR-1.4: Human-in-the-Loop Interrupt Gate**  
  For sensitive tool executions (e.g., `book_intro_call`), the graph **SHALL** invoke `interrupt()` to transition execution into an `interrupted` state, halting execution until an authorized external HTTP payload (`Command({ resume: true })`) resumes execution.
- **FR-1.5: Typed State Event Streaming**  
  The backend **SHALL** push typed node transition events (`AgentNodeBadge`: `routing`, `retrieving`, `reranking`, `synthesizing`, `interrupted`, `completed`) to the client over Server-Sent Events (SSE) or WebSockets.

### Module 2: Model Context Protocol (MCP) Interface
- **FR-2.1: Specification Compliance**  
  The MCP service **SHALL** strictly conform to the **2026-07-28 Stateless Streamable HTTP specification**, executing all client interactions without requiring persistent in-memory session IDs (`Mcp-Session-Id`) or sticky load-balancer affinity.
- **FR-2.2: Header-Based Routing**  
  The MCP server **SHALL** route incoming requests using standard `Mcp-Method` and `Mcp-Name` HTTP headers with payload validation adhering to JSON Schema Draft 2020-12.
- **FR-2.3: Tool Exposure**  
  The MCP server **SHALL** expose three production-ready tools:
  1. `search_architecture_docs`: Semantic & keyword retrieval over project engineering specifications.
  2. `get_system_benchmarks`: Structured retrieval of verified p95 latency, Recall@5, and cache hit metrics.
  3. `book_intro_call`: Interactive scheduling workflow protected by the LangGraph interrupt gate.
- **FR-2.4: Third-Party Client Compatibility**  
  The MCP server **SHALL** be discoverable and executable by standard external MCP clients, specifically Cursor IDE and Claude Desktop.

### Module 3: Multi-Stage Hybrid Retrieval (RAG Engine)
- **FR-3.1: Structure-Aware Document Ingestion**  
  The ingestion pipeline **SHALL** parse technical documents, architectural specifications, and resume content preserving Markdown AST headers, tables, and code blocks without mid-sentence truncations.
- **FR-3.2: Dual-Vector Generation**  
  For each ingested chunk, the system **SHALL** generate:
  1. A 768-dimensional dense vector via Google `text-embedding-004`.
  2. A sparse lexical token frequency vector using BM25.
- **FR-3.3: Hybrid Query Execution**  
  The retrieval engine **SHALL** execute parallel dense and sparse queries against Pinecone using linear score interpolation (`alpha = 0.5`) with a `dotproduct` metric, returning the top-25 candidate chunks.
- **FR-3.4: Cross-Encoder Reranking**  
  Candidate chunks **SHALL** pass through a cross-encoder model (`bge-reranker-v2-m3`), pruning the result set down to the top-5 highest-scoring passages before feeding context into LLM synthesis.
- **FR-3.5: Citation Grounding**  
  All synthesized responses **SHALL** include deterministic Markdown citations referencing source document IDs and section anchors.

### Module 4: Observability, Tracing & Quality Assurance
- **FR-4.1: End-to-End Distributed Tracing**  
  Every inbound request **SHALL** generate a W3C-compliant `traceparent` header propagated across Next.js UI, NestJS API, LangGraph nodes, and MCP tool executions into Langfuse Cloud v4.
- **FR-4.2: Granular Cost & Token Accounting**  
  The observability engine **SHALL** record exact input tokens, output tokens, execution duration (ms), and USD/INR cost per individual node execution.
- **FR-4.3: Automated Regression CI Gate**  
  GitHub Actions **SHALL** execute an evaluation suite against a 50-case golden dataset on every Pull Request.
- **FR-4.4: Quality Threshold Enforcement**  
  The CI pipeline **SHALL** automatically fail and block production deployments if average LLM-as-a-judge Faithfulness drops below `0.88` or Answer Relevance drops below `0.85`.

### Module 5: Client Presentation & 3D Interactive UI
- **FR-5.1: 3D Scene Viewport Synchronization**  
  The Next.js 16 frontend **SHALL** consume `CopilotStateStreamEvent` payloads to trigger camera rotations, mesh highlights, or focus animations on specific 3D nodes (e.g., Kovaad, SEG-PACE) matching query topics.
- **FR-5.2: Glass-Box Telemetry Inspector**  
  The UI **SHALL** provide a dedicated "Inspect Agent Trace" panel displaying real-time execution flamegraphs, node durations, reranker scores, and Langfuse trace links for every assistant response.
- **FR-5.3: Public MCP Integration Drawer**  
  The UI **SHALL** provide a modal with a one-click copyable configuration snippet enabling immediate connection from Cursor IDE.

---

## 6. Non-Functional Requirements (NFR)

### 6.1 Performance & Latency SLAs
```
+---------------------------------------------------------------------------------+
| Request Type                          | Target SLA (p50) | Maximum SLA (p95)    |
+---------------------------------------------------------------------------------+
| Semantic Cache Hit (Redis)            | < 40 ms          | < 80 ms              |
| First-Token Stream Latency (TTFT)     | < 350 ms         | < 450 ms             |
| End-to-End RAG Synthesis (Cold Query) | < 1.2 s          | < 2.2 s              |
| MCP Tool Execution Round-Trip         | < 150 ms         | < 300 ms             |
| Cold-Start Container Initialization   | < 800 ms         | < 1.4 s              |
+---------------------------------------------------------------------------------+
```

### 6.2 Scalability & Availability
- **NFR-2.1: Scale-to-Zero Architecture**  
  All compute instances on GCP Cloud Run **MUST** configure `min-instances = 0` to ensure ₹0 idle hosting expenditure.
- **NFR-2.2: Horizontal Concurrency**  
  The backend orchestrator and MCP server **MUST** support horizontal container scaling behind Google Cloud Load Balancer without state corruption or session dropouts.
- **NFR-2.3: Uptime SLA**  
  The public presentation and API endpoints **SHALL** maintain 99.9% uptime within free-tier quotas.

### 6.3 Security, Tenancy & Guardrails
- **NFR-3.1: Token-Bucket Rate Limiting**  
  All public endpoints **MUST** enforce Upstash Redis rate limiting capped at **15 requests per IP per hour**, returning HTTP status code `429 Too Many Requests` upon breach.
- **NFR-3.2: Prompt Injection Defense**  
  All user inputs **MUST** pass through a deterministic sanitizer blocking system-prompt override markers (e.g., `Ignore previous instructions`, `System: override`) prior to graph ingestion.
- **NFR-3.3: Secret Management**  
  No API keys, database credentials, or secret tokens **SHALL** be committed to version control. Production keys **MUST** be resolved via GCP Secret Manager or encrypted environment configurations.

### 6.4 Reliability & Fault Tolerance
- **NFR-4.1: Database Disconnect Resilience**  
  If the PostgreSQL checkpointer experiences transient network timeouts, the orchestrator **MUST** retry checkpoint commits using exponential backoff (max 3 retries, base delay 200ms) before terminating the graph thread.
- **NFR-4.2: Graceful Degradation**  
  If Pinecone or cross-encoder rerankers experience service outages, the RAG worker **SHALL** degrade gracefully to cached responses or direct model parametric reasoning with explicit user-facing disclaimers.

---

## 7. System Architecture & Component Topology

```mermaid
flowchart TD
    subgraph PresentationTier ["1. Presentation & Client Tier (Vercel)"]
        Web["Next.js 16 App Router (Turbopack)"]
        ThreeCanvas["React Three Fiber (3D Node Viewport)"]
        GlassBox["Glass-Box Telemetry Drawer"]
        MCPClientUI["One-Click Cursor MCP Connector"]
    end

    subgraph EdgeSecurity ["2. Edge & Ingress Security Tier"]
        UpstashRedis["Upstash Serverless Redis\n• Rate Limiter (15 req/hr/IP)\n• Semantic Response Cache (<80ms)\n• BullMQ Queue Broker"]
    end

    subgraph ComputeTier ["3. Orchestration & Execution Tier (GCP Cloud Run)"]
        NestApp["NestJS 12 Orchestrator API (Port 4000)"]
        
        subgraph GraphEngine ["LangGraph v1.2+ Engine"]
            Supervisor["Supervisor Node"]
            WorkerRAG["Specialist Worker: Hybrid RAG"]
            Worker3D["Specialist Worker: 3D Scene Controller"]
            WorkerBooking["Specialist Worker: Booking Ops"]
            InterruptGate{"interrupt() Gate"}
        end
        
        MCPServer["Stateless Streamable HTTP MCP Server (Port 5001)\n(2026-07-28 Spec: Mcp-Method / Mcp-Name)"]
    end

    subgraph StatePersistence ["4. Durable Persistence Tier (PostgreSQL)"]
        PostgresSaver["Supabase / Neon PostgreSQL\n• LangGraph PostgresSaver (Thread Snapshots)\n• Checkpoint Blobs & Conversation State"]
    end

    subgraph RetrievalTier ["5. Multi-Stage Retrieval Tier"]
        DenseEmbed["Google text-embedding-004 (768-dim)"]
        SparseBM25["BM25 Lexical Keyword Extractor"]
        PineconeStore["Pinecone Starter (portfolio-hybrid, dotproduct)"]
        CrossReranker["Cross-Encoder (bge-reranker-v2-m3: Top-25 -> Top-5)"]
    end

    subgraph ObservabilityTier ["6. Observability & CI Quality Tier"]
        LangfuseCloud["Langfuse Cloud v4 SDK (W3C Traces, Tokens, Costs)"]
        GHActions["GitHub Actions CI Pipeline (50-Case Golden Eval Suite)"]
    end

    Web -->|HTTPS / SSE| UpstashRedis
    UpstashRedis --> NestApp
    NestApp --> GraphEngine
    GraphEngine <--> PostgresSaver
    GraphEngine --> MCPServer
    WorkerRAG --> DenseEmbed & SparseBM25
    DenseEmbed & SparseBM25 --> PineconeStore
    PineconeStore --> CrossReranker
    CrossReranker --> WorkerRAG
    WorkerBooking --> InterruptGate
    NestApp -.->|OpenTelemetry Spans| LangfuseCloud
    GHActions -.->|Regression Check| LangfuseCloud
```

---

## 8. Vendor Integration & Cloud Resource Allocation Matrix

| Service Provider | Provisioned Resource | Operational Role | Metric / Allocation Limit | Target Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel** | Hobby CDN Hosting | Next.js 16 3D Web Application | 100 GB Bandwidth / Month | **₹0** |
| **Google Cloud (GCP)** | Cloud Run Services | `orchestrator` & `mcp-server` containers | 2M Requests, 180k vCPU-sec free (`min=0`) | **₹0** |
| **Google AI Studio** | `gemini-2.5-flash` API | LLM Reasoning, routing & embeddings | 15 RPM, 1M TPM free tier | **₹0 – ₹200** |
| **Supabase / Neon** | Managed PostgreSQL | LangGraph `PostgresSaver` Checkpoints | 500 MB database free storage | **₹0** |
| **Upstash** | Serverless Redis | Rate limiter, semantic cache, BullMQ | 500k commands / month free | **₹0** |
| **Pinecone** | Starter Vector Index | Hybrid dense-sparse index (`portfolio-hybrid`) | 1 Index, 2 GB storage free | **₹0** |
| **Langfuse Cloud** | Hobby Plan | OpenTelemetry distributed tracing & evals | 50,000 trace units / month free | **₹0** |
| **GCP Billing Alert** | Cloud Monitoring Alert | Hard cost-runaway circuit breaker | Hard threshold set at **₹400 ($5 USD)** | **₹0** |
| **Total Target Monthly Spend** | | | | **₹0 – ₹350 / mo** |

---

## 9. Delivery Milestones & Work Breakdown Structure (WBS)

```
WBS Level 1: Full Platform Delivery (8-Week Build Window)
├── 1.0 Phase 1: Core Stateful Orchestration & Client Streaming (Weeks 1–2: Nov 16 – Nov 29)
│   ├── 1.1 Monorepo & TypeScript Compilation Setup (Task 1.1) [COMPLETED]
│   ├── 1.2 Multi-Cloud Free Tier Provisioning & Health Gate (Task 1.2)
│   ├── 1.3 LangGraph v1 StateGraph & PostgresSaver Checkpointing (Task 1.3)
│   ├── 1.4 Specialist Worker Graphs & Human-in-the-Loop Interrupt Gate (Task 1.4)
│   └── 1.5 SSE/WebSocket Typed Event Streaming to Next.js 3D Viewport (Task 1.5)
├── 2.0 Phase 2: Stateless MCP & Precision Hybrid Retrieval (Weeks 3–4: Nov 30 – Dec 13)
│   ├── 2.1 Stateless Streamable HTTP MCP Server (2026-07-28 Spec) (Task 2.1)
│   ├── 2.2 Cursor IDE / Claude Desktop Live Tool Discovery (Task 2.2)
│   ├── 2.3 Structure-Aware Markdown Document Ingestion Pipeline (Task 2.3)
│   └── 2.4 Pinecone Dense + BM25 Sparse + BGE Cross-Encoder Reranker (Task 2.4)
├── 3.0 Phase 3: Telemetry, Observability & Automated CI Evals (Weeks 5–6: Dec 14 – Dec 27)
│   ├── 3.1 Langfuse v4 OpenTelemetry Hierarchical Trace Instrumentation (Task 3.1)
│   ├── 3.2 Next.js "Glass-Box" Real-Time Telemetry Inspector UI (Task 3.2)
│   ├── 3.3 50-Case Curated Golden Evaluation Dataset Generation (Task 3.3)
│   └── 3.4 GitHub Actions CI Eval Quality Gate (Faithfulness >= 0.88) (Task 3.4)
└── 4.0 Phase 4: Production Hardening, Cloud Run IaC & System Design (Weeks 7–8: Dec 28 – Jan 10)
    ├── 4.1 Upstash Redis Rate Limiting & Sub-80ms Semantic Cache (Task 4.1)
    ├── 4.2 Terraform IaC for GCP Cloud Run, Secrets & ₹400 Billing Alert (Task 4.2)
    ├── 4.3 3 Interactive System Architecture Blueprints & Public Portfolio Launch (Task 4.3)
    └── 4.4 6 Timed Whiteboard Mocks & 3-Minute Architecture Walkthrough (Task 4.4)
```

---

## 10. Risk Management & Failure Mitigation Matrix

| Risk ID | Risk Description | Severity | Probability | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | LLM Hallucination on Technical Project Specs | High | Medium | Enforce strict citation grounding; filter context with cross-encoder reranker; block unfaithful responses via CI eval gate. |
| **RSK-02** | GCP Cloud Run Cold-Start Latency (>2s) | Medium | High | Optimize container size with multi-stage Node Alpine builds; keep bundle under 120MB; implement client loading badges. |
| **RSK-03** | Viral Traffic Triggering Runaway LLM API Bills | High | Low | Enforce strict per-IP token-bucket rate limits (15 req/hr) in Upstash Redis; set GCP Billing budget alert at ₹400. |
| **RSK-04** | Checkpointer Database Connection Drop | High | Low | Configure Supabase/Neon connection pooler; wrap `PostgresSaver` in exponential backoff retry interceptor. |
| **RSK-05** | MCP Protocol Drift Across Tool Clients | Medium | Medium | Adhere strictly to the JSON Schema Draft 2020-12 and the official 2026-07-28 Stateless Streamable HTTP specification. |

---

## 11. Acceptance & Sign-off Criteria (Definition of Done)

The implementation **SHALL NOT** be deemed production-ready or marked as completed until all following validation criteria pass:

1. **State Recovery Verification:** Stopping and restarting the NestJS orchestrator process mid-conversation recovers 100% of state history upon the next query using the same `thread_id`.
2. **Interrupt Verification:** Executing `book_intro_call` pauses execution, writes an `interrupted` record to PostgreSQL, and does not fire external webhooks until explicitly resumed via authorized POST payload.
3. **Retrieval Benchmark:** The hybrid retrieval pipeline achieves a verified **Recall@5 >= 90%** on exact-keyword queries (e.g., `SEG-PACE`, `SN770`, `Cloud Run`) vs. dense-only baseline.
4. **Tool Discovery:** Cursor IDE detects all 3 MCP tools over the public HTTP endpoint and executes tool calls with valid JSON outputs.
5. **CI Quality Gate:** Opening a Pull Request runs the 50-case evaluation suite in GitHub Actions, rendering a verified green checkmark with average faithfulness >= 0.88.
6. **Infrastructure Reproducibility:** Running `terraform apply` in `infra/terraform` provisions the entire GCP Cloud Run environment from scratch with zero manual console intervention.
