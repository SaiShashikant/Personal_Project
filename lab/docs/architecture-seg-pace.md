# SEG-PACE

**Document Identifier:** `ARCH-SPEC-SEGPACE-v3.0`  
**System:** SEG-PACE, an enterprise manufacturing platform for procurement, sales pricing, and finance  
**Sai's role:** Frontend developer on contract, January 2026 – August 2026, Vindago Innovations LLP  
**What Sai edited:** Mainly the frontend. A little of the backend.  

---

## 1. What the platform is

SEG-PACE is a manufacturing platform for procurement, sales pricing, and financial reporting. People use a React dashboard. That dashboard talks to a FastAPI service, which reads SAP financial files and stores data in PostgreSQL. Sign-in is on Azure.

Sai did not design that backend, the SAP ingestion pipelines, the schedulers, or the Azure setup. Those already belonged to the project. His work was the screens, and a small set of backend changes those screens needed.

## 2. What Sai built

### 2.1 Frontend, the main work

The dashboard is React, TypeScript, Vite, MUI, TanStack Query, Jotai, and CASL.

- Procurement: cost-breakdown flows, raw-material purchase programs, price-premise workflows, approvals, versioning, and autosave for foreign exchange and raw-material rates.
- Sales pricing: a workspace for currency and material conversions, and for master data across business units and customer-part links.
- Finance: high-volume screens for profitability, financial accounting, and net sales, with Excel upload and download in both directions.
- Access: CASL rules on the screens so each role only sees the actions it is allowed to take.

### 2.2 Backend, a little

Alongside those screens he made small backend edits. He did not own the FastAPI service, the SAP KE24 or FI parsers, the background jobs, or the Azure storage setup.

## 3. How a request moves

```
[ Procurement, sales, and finance users ]
                 │
                 ▼
[ React dashboard — Sai's main work ]
  procurement, sales pricing, finance screens
  CASL on the screens
                 │
                 ▼
[ FastAPI service — existing project backend ]
  SAP financial files, PostgreSQL
  Sai changed only a little of this
                 │
                 ▼
[ Azure sign-in ]
```
