# System Architecture Specification: Ko-VaaD Communication & Conversation Training Platform

**Document Identifier:** `ARCH-SPEC-KOVAAD-v2.0`  
**System Name:** Ko-VaaD (https://kovaad.ai) — AI-Powered Communication & Conversation Training Platform  
**Production Website:** https://kovaad.ai | **Web App Portal:** https://app.kovaad.ai  
**Lead Engineer / Architect:** Sai Shashikant  
**Repository Source:** `/Users/saishashikant/Workspaces/Kovaad` & `app.kovaad.ai`  
**Classification:** Production Engineering Deep-Dive  

---

## 1. Executive Summary & Clinical Context

Ko-VaaD (accessible at https://kovaad.ai, with the web app at https://app.kovaad.ai) is an AI-powered communication and conversation training platform designed to help children with autism build real-world conversation skills. The platform supports autistic children and teens, coaches, Speech-Language Pathologists (SLPs), and guardians through guided real-world conversational practice.

### 1.1 The Clinical Challenge
In speech-language pathology, conversational competence requires **pragmatic language skills**:
1. **Topic Initiation:** Choosing or starting what to talk about.
2. **Topic Maintenance:** Staying on the same idea across multiple turns without abruptly derailing.
3. **Topic Development:** Expanding ideas with relevant details, questions, or reciprocal comments.
4. **Topic Closure & Predictable Shifting:** Wrapping up one subject before shifting to another in a clear, agreed manner.

### 1.2 The Engineering Challenge
Conversational AI in a pediatric clinical setting faces strict production constraints:
- **Zero Hallucinated Drift:** Standard chat agents easily drift off-topic or overwhelm neurodivergent learners with open-ended ambiguity.
- **Provider Redundancy & Cost Efficiency:** No single LLM provider guarantees 100% uptime or uniform latency. The platform must dynamically switch between OpenAI (GPT-4o), Google (Gemini 2.5 Flash), Anthropic (Claude 3.5 Sonnet), and local models (Ollama).
- **Sub-200ms Audio Latency:** Voice-driven interaction requires bidirectional WebSocket audio streaming and resilient speech-to-text (STT) failover.
- **Real-Time Safety & Red-Flag Detection:** Any expression of distress, behavioral red flags, or clinical boundary violations must immediately notify coaches and guardians without breaking the active session.
- **Multi-Session Developmental Recall:** Long-term progress tracking across weeks of therapy requires dual-tier memory (Pinecone vector search for semantic dialogue retrieval + Firestore for structured clinical records).

---

## 2. High-Level Architecture (HLD)

```
[ Trainee / Guardian / SLP Client: Next.js (app.kovaad.ai) + Chat UI Kit ]
                               │
               ┌───────────────┴───────────────┐
               ▼ (WSS / Socket.IO)             ▼ (HTTPS / REST)
     [ Transcription & Chat Gateways ]      [ Fastify + NestJS 11 Microservices ]
     • Audio stream chunking                • Auth, Members, Payments, Profile
     • Sub-200ms STT pipeline               • Session orchestration & TOC engine
               │                                       │
               ├───────────────────────────────────────┤
               ▼                                       ▼
  [ Speech STT Manager Service ]            [ TopicOrchestrationService (TOC) ]
  • Google Cloud Speech STT                 • Time-gap session decay evaluation
  • OpenAI Whisper STT fallback             • 5-way turn classification
               │                            • Interest playlist ranking & turn budget
               └───────────────────┬───────────────────┘
                                   │
                                   ▼
         [ LangChain Multi-Model Orchestrator (ModelManagerService) ]
         • Dynamic routing: GPT-4o / Gemini 2.5 Flash / Claude 3.5 Sonnet / Ollama
         • Token usage normalization (Gemini metadata vs. OpenAI usage)
                                   │
         ┌─────────────────────────┴─────────────────────────┐
         ▼                                                   ▼
[ Dual-Tier Memory & Retrieval ]                [ Safety & Progress Analytics ]
  • Pinecone: text-embedding-3-small              • RedFlagAlertService (child facts)
  • Firestore: Trainee logs & TOC state           • WebSocket alerts to coaches
  • Redis: Session cache & Pub/Sub                • Mailgun emergency dispatch
                                                  • PDFKit multi-session reporting
```

---

## 3. Low-Level Component Design (LLD)

### 3.1 LangChain Multi-Model Orchestration (`ModelManagerService` & `LangChainService`)
Located in `chats.backend.kovaad.ai/src/llmintegration/langchain/`:
- **Dynamic Provider Selection:** Models are dynamically instantiated and retrieved at invocation time rather than hard-coded at startup.
  ```typescript
  // ModelManagerService selects provider based on tenant config, cost tier, and latency SLA
  this.chatModel = await this.modelManager.getModel();
  ```
- **Context Normalization:** Filters out raw internal system messages from multi-turn dialogues and reconstructs sanitized clinical prompts with structured system directives and child context.
- **Cross-Provider Token Normalization:** Different LLM APIs return disparate token structures. Kovaad normalizes across all provider shapes:
  ```typescript
  const usageMeta = responseChunk?.usage_metadata; // Gemini (google-genai) shape
  const usageOai = responseChunk?.usage;           // OpenAI shape
  const usageLegacy = responseChunk?.response_metadata?.tokenUsage; // Legacy OpenAI

  if (usageMeta) {
    tokensUsed.prompt_tokens = usageMeta.input_tokens ?? 0;
    tokensUsed.completion_tokens = usageMeta.output_tokens ?? 0;
    tokensUsed.total_tokens = usageMeta.total_tokens ?? (tokensUsed.prompt_tokens + tokensUsed.completion_tokens);
  } else if (usageOai) {
    tokensUsed.prompt_tokens = usageOai.prompt_tokens ?? 0;
    tokensUsed.completion_tokens = usageOai.completion_tokens ?? 0;
    tokensUsed.total_tokens = usageOai.total_tokens ?? 0;
  }
  ```

### 3.2 Topic of Conversation (TOC) Clinical State Machine (`TopicOrchestrationService`)
Located in `chats.backend.kovaad.ai/src/chats/topic-orchestration.service.ts`:
- **Time-Gap Session Decay:** When a trainee pauses or resumes a session, the system evaluates time elapsed since the last turn:
  - **`continue` (< 15 mins):** Seamless continuation of the immediate conversational topic.
  - **`verify_continuation` (15–45 mins):** Gently checks whether the trainee wants to resume the previous topic or transition.
  - **`fresh_greeting` (> 45 mins):** Resets topic state, presents a fresh welcoming anchor, and re-engages interest playlists.
- **5-Way Turn Classification:** Evaluates each child utterance to guide conversation:
  1. `on_topic`: Child maintained focus; increment on-topic dose counter.
  2. `expand`: Child added relevant detail or initiated reciprocal question.
  3. `off_topic`: Child drifted; orchestrator deploys gentle conversational bridge.
  4. `new_topic`: Child intentionally signaled topic shift.
  5. `minimal`: One-word or low-energy response; orchestrator prompts with structured choices.
- **Interest Playlist Scoring:** Ranks trainee hobbies, favorite characters, and interest topics to dynamically weave high-affinity anchors into therapeutic prompts.

### 3.3 Real-Time Voice Gateway & Speech STT (`STTManagerService`)
Located in `chats.backend.kovaad.ai/src/speech/` and `src/websocket/`:
- **Bidirectional Streaming:** Socket.IO gateway (`transcription.gateway.ts`) ingests chunked binary PCM audio streams directly from the trainee's browser or mobile app.
- **Resilient Multi-Provider Fallback:**
  - Primary: Google Cloud Speech-to-Text streaming recognise API (sub-180ms latency).
  - Fallback: OpenAI Whisper STT API activated automatically if Google Speech returns connection drops or degraded confidence scores.
- **Visual Feedback Integration:** Emits real-time typing indicators and mic activity state back to `app.kovaad.ai` to minimize learner frustration.

### 3.4 Clinical Safety & Red-Flag Alerts (`RedFlagAlertService`)
Located in `chats.backend.kovaad.ai/src/chats/red-flag-alert.service.ts`:
- **Safeguarding Autistic Learners:** Continuously monitors live conversational therapy sessions for autistic children, analyzing child turn facts for distress markers, safety triggers, or clinical boundary violations without disrupting conversational flow.
- **Child Turn Facts Extraction:** Real-time semantic analysis evaluates incoming child utterances for behavioral risk factors and emotional distress indicators.
- **Zero-False-Negative Alert Dispatch:**
  - Emits instant WebSocket notifications (`notifications.gateway.ts`) to active coach, therapist, and SLP dashboards.
  - Asynchronously dispatches verified safety alert summaries via Mailgun API directly to registered guardians.
  - Preserves full conversational context in Firestore with timestamped evidence for SLP review.

### 3.5 Pinecone Vector Memory & Firestore Sync (`ChatsVectorDbService`)
Located in `chats.backend.kovaad.ai/src/chats/chats-vector-db.service.ts`:
- **OpenAI `text-embedding-3-small` (1536 dimensions):** Generates sparse/dense embeddings for historical conversational turns.
- **Multi-Session Long-Term Recall:** Enables the AI assistant to recall specific stories, accomplishments, or emotional experiences shared by the child weeks earlier.
- **Dual-Tier State Synchronization:**
  - Pinecone holds unstructured semantic vectors partitioned by learner namespace.
  - Firebase Firestore holds structured trainee profiles, guardian settings, SLP notes, and verified clinical milestone logs.

### 3.6 Automated Clinical Progress & PDF Reporting Engine
Located in `chats.backend.kovaad.ai/src/chats/chat-analysis.service.ts` & `PDFKit`:
- **Trainee Social Response-Delay Tracking:** Measures interval (in seconds) between AI prompt delivery and child voice/text response, tracking processing speed improvements over time.
- **Multi-Session Analysis:** Asynchronously analyzes multi-session chat histories in parallel, extracting topic maintenance rates, question asking frequency, and vocabulary growth.
- **Brand-Consistent PDF Generation:** Uses `pdfkit` and `svg-to-pdfkit` with embedded vector logos, custom styling, and clean page-break algorithms to deliver exportable progress reports for parents and clinical insurance documentation.

---

## 4. Production Verification & Microservice Layout

```
Kovaad Workspace Architecture:
├── app.kovaad.ai/               # Next.js 16 Web Portal (Trainee, Guardian, SLP)
├── chats.backend.kovaad.ai/      # Fastify + NestJS 11 LLM & Audio Engine
│   ├── src/llmintegration/      # LangChain multi-model orchestration
│   ├── src/chats/               # TOC state machine, Pinecone vector db, red-flag alert
│   ├── src/speech/              # Google Speech & OpenAI Whisper STT manager
│   ├── src/websocket/           # Socket.IO audio transcription gateway
│   └── src/training-skills/     # SLP curriculum & module skill sets
├── auth.backend.kovaad.ai/       # Identity, JWT & Role verification
├── members.backend.kovaad.ai/    # Center head, coach & guardian relationships
├── payments.backend.kovaad.ai/   # Stripe & subscription management
├── profile.backend.kovaad.ai/    # Learner clinical profile & baseline scores
└── users.backend.kovaad.ai/      # User registry & RBAC
```
