# Web Client (`apps/web`)

The presentation tier and 3D Systems Control Room for `sai-ai-systems-lab`.

---

## 🏗️ Architecture Role

- **Framework:** Next.js 16 (App Router, Turbopack/Webpack, Tailwind CSS)
- **Port:** `3000`
- **Key Responsibilities:**
  1. **3D Systems Mind-Map Viewport:** React Three Fiber 3D constellation visualizer rendering the system architecture hubs and branching skill nodes.
  2. **Copilot Drawer:** Real-time conversational interface connected via SSE to the NestJS orchestrator (`/api/graph/threads/[threadId]/stream`).
  3. **Live Badge Stream Projections:** Real-time indicator badges (`Routing → Retrieving → Reranking → Synthesizing → Interrupted → Completed`).
  4. **Glass-Box Telemetry Drawer:** Inspects node latency (ms), token breakdown, and USD/INR cost per message.
  5. **One-Click Cursor MCP Connector:** Modal providing copyable MCP configurations for external IDEs.

---

## ⚡ Development

```bash
# Start Next.js dev server on port 3000
pnpm --filter web dev

# Production build
pnpm --filter web build
```
