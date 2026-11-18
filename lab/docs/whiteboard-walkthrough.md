# Architecture walkthrough

Timed notes for the control room: a LangGraph supervisor, a stateless MCP server, hybrid retrieval, and a glass-box trace. Draw boxes, arrows, and the failure mode. Leave secrets, account ids, and hostnames off the board.

## 3-minute spoken walkthrough

- **0:00** A visitor message hits the Next.js page, which streams `POST /api/graph/threads/:id/stream` to the NestJS orchestrator.
- **0:25** The supervisor routes on the text. “show the kovaad architecture” focuses the Ko-VaaD node and replies “Focusing the Ko-VaaD architecture (kovaad.ai).” “what is Kovaad?” retrieves and still moves the camera. “book an intro call” pauses on `interrupt()` until Approve or Decline.
- **0:55** Retrieval calls the stateless MCP tool `search_architecture_docs`. Locally that is BM25 plus a hash embedding, fused at alpha 0.5, then a lexical rerank to five passages. With Pinecone and `BGE_RERANKER_URL` set, the same tool uses the dense-sparse index and the cross-encoder.
- **1:25** Gemini answers from those passages and must cite the chunk ids. The stream badges are Routing, Retrieving, Reranking, Synthesizing, Completed.
- **1:50** The glass box draws those spans as a flamegraph with durations, token counts, and USD plus the rupee equivalent at ₹83 per dollar. The same trace can publish to Langfuse when the project keys are set.
- **2:20** Repeat questions return from the semantic cache. The token bucket is 15 requests per IP per hour, and that cap is switched off until a public launch. Cloud Run is declared with `min-instances = 0` and a ₹400 billing alert, so idle cost stays at zero.
- **2:45** Stopping the orchestrator mid-booking keeps the interrupt in Postgres. Resume with the same thread id books the call only after approval.

## Whiteboard 1 — Supervisor and workers (8 minutes)

**Prompt:** How does one message become a scene move, a booking, or an answer?

**Draw:** Next.js → orchestrator `StateGraph` → supervisor → three edges: scene, booking, rag. Mark scene as no model call.

**Say:** Routing is keyword-based. “show the kovaad architecture” only moves the camera. A what, how, or why question retrieves, and if it names Kovaad or SEG-PACE the camera moves there too. Booking words pause the graph.

**Failure:** A question that mentions “show the” and does not ask what, how, or why is a scene move, so it never retrieves. Ask “how does checkpointing work” when you want documents.

## Whiteboard 2 — Checkpoint and the booking interrupt (8 minutes)

**Prompt:** What happens if the process dies after the visitor asks to book a call?

**Draw:** `interrupt()` → PostgresSaver row for `thread_id` → resume `Command({ resume: true | false })`. Show `bookIntroCall` only on the true path.

**Say:** The booking node starts over on resume, so the interrupted badge is emitted only inside the `interrupt()` catch. Decline stores “Intro call was not booked.” and does not call the booker.

**Failure:** Resume without the same thread id starts a new conversation and loses the pause.

## Whiteboard 3 — Stateless MCP (8 minutes)

**Prompt:** How can Cursor call the same tools as the orchestrator?

**Draw:** One `POST /mcp`. Route on `Mcp-Method` and `Mcp-Name`, or on a JSON-RPC body. No `Mcp-Session-Id`. Tools: `search_architecture_docs`, `get_system_benchmarks`, `book_intro_call`.

**Say:** The page’s Connect Cursor drawer copies that URL. Horizontal scale does not need sticky sessions. Prompt-injection text is rejected before a tool runs.

**Failure:** A client that expects an initialize handshake still works, because `tools/call` does not require one. A missing Redis URL makes `POST /index` return 503.

## Whiteboard 4 — Hybrid retrieval (10 minutes)

**Prompt:** Why does exact text like `SEG-PACE` survive search?

**Draw:** Markdown chunker (heading breadcrumb, unique citation) → BM25 and dense in parallel → fuse alpha 0.5 → top 25 → rerank to top 5. Label the default reranker `lexical-fallback` and the optional one `bge-reranker-v2-m3`.

**Say:** Decimals and requirement ids are not sentence breaks. Each chunk under one heading gets its own citation so a later chunk cannot overwrite an earlier hit. The eval set scores whether the fact is still inside the retrieved text. The gate is faithfulness 0.88 and relevance 0.85.

**Failure:** Until the Pinecone host, Pinecone key, and Gemini key are all set, search stays on the local markdown file. Until `BGE_RERANKER_URL` is set, scores are lexical overlap.

## Whiteboard 5 — Glass box and the eval gate (8 minutes)

**Prompt:** How do you show an interviewer that the answer was not a guess?

**Draw:** `traceparent` → span per badge → flamegraph. Under it, passage score, citation, excerpt. Beside the deploy arrow, GitHub Actions running the 50-case set.

**Say:** CI uses the grounded-passage scorer so pull requests do not spend model credits. `EVAL_JUDGE=gemini` switches that run to the model judge. Langfuse and rupee cost appear when their env values are set.

**Failure:** A cache hit replays the stored answer and passages. It does not write a new checkpoint, so history for that fresh thread id can be empty.

## Whiteboard 6 — Cost ceiling (8 minutes)

**Prompt:** How does this stay inside ₹0–₹350 a month?

**Draw:** Token bucket 15 requests per IP per hour, 24-hour semantic cache, Cloud Run `min-instances = 0`, Secret Manager, billing budget “sai-ai-systems-lab 400 INR” at 50% and 100%.

**Say:** With the cap on, the 16th request is HTTP 429 with the message “429 Too Many Requests.” The cap is off for local use. Health checks and history are not limited. Terraform creates the secret shells. Secret versions are added outside Terraform so values never enter the plan.

**Failure:** Applying Terraform still needs a project id, a billing account, and three built images. The files alone do not create the cloud project.
