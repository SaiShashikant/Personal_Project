# Current project: Sai's portfolio

This is the project in this workspace. The live site is https://saishashikant-2101e.web.app. It is a static Next.js export hosted on Firebase. Sai Shashikant is D S N Shashikant, a Full Stack + AI Engineer.

## Pages

The site has three screens. Home is a scroll-driven opening with About, Projects, Testimonials, and Contact. The resume is at /resume. Ask me is at /systems-lab.

One floating header reaches Home, About, Projects, Testimonials, Contact, the resume, and Ask me on phone and desktop.

## Resume page

On a phone the resume is the HTML page, sized for a small screen. The header shows the name, the title Full Stack + AI Engineer, the email, the phone, and short links for Portfolio, LinkedIn, and GitHub. On a desktop the same resume is the PDF, shown as one continuous sheet with the page gap removed. A Download PDF button stays on the page.

## Ask me

Ask me is the chat on /systems-lab. It answers from this resume and from the systems behind the work. The page calls a NestJS orchestrator on Google Cloud Run. That service runs a LangGraph flow, asks a stateless MCP server to search, and stores the thread in Postgres. Search mixes meaning and keywords in Pinecone. The reply model is Gemini, not an OpenAI key.

The hosted site must call https://orchestrator-vbcesiihva-el.a.run.app. If the build falls back to http://localhost:4000, the browser asks to access other apps on the device and the chat fails.

## Projects the site presents

### Ask me

Next.js, LangGraph, MCP, Pinecone, PostgreSQL, and Cloud Run. A chat over this resume and the systems behind it: a Next.js interface, a LangGraph orchestrator, and a stateless MCP server for tools. Search mixes meaning and keywords in Pinecone, the thread is stored in Postgres, and the services run on Google Cloud Run. The site is hosted on Firebase.

### Kovaad

Next.js, NestJS, Socket.IO, and Google Cloud. AI conversation training for children. Sai has been at Kovaad Technologies Private Limited since October 2020, full time, in Delhi. He took the platform from an early MVP to a production system used daily by trainees, guardians, therapy centers, and admins. He designs and ships features end to end: Next.js role-based dashboards, NestJS microservices on GCP Cloud Run behind Kong, real-time Socket.IO chat and voice, and multi-model LLM orchestration with LangChain and RAG.

Key work at Kovaad: primary author of 4 of the 6 NestJS microservices (chats, users, members, payments), plus more than 1,000 commits to the main Next.js application. One LangChain model layer in front of Gemini, OpenAI, Anthropic, and Llama. Child-safety controls from live chats, including red-flag alerts, trainee suspension with forced logout and token revocation, and an append-only audit trail. Real-time notifications for all 4 user roles, stored in Firestore and delivered over WebSocket, across more than 20 event types. A share of a 670-plus case automated test suite.

The role-based dashboards are Admin, Center Head, Instructor, and Observer. Auth and access control use Firebase. Subscriptions use Razorpay. Speech uses Google speech-to-text and Whisper, with text-to-speech in the session loop.

### Kovaad prompt type

The live trainee reply uses a system prompt. The model does not choose the lesson step.

The prompt has four layers:

1. Persona. The template opens as a named contact, such as a parent at a given level, talking to that child. Placeholders such as persona name, user age, and the selected topic are filled from the trainee, the contact, and the session.
2. Instruction with constraints. The module file (answering questions, asking questions, standard conversation, and the others) states the cycle, the question order, what counts as a fact, and what the reply must not do. Wrong and right lines are examples inside the instruction.
3. A control line for this turn. TopicOrchestrationService appends one mandatory line, for example "Answering practice, reply 1 of 4. Ask one What question." The prompt tells the model to follow that line. The state machine owns the step.
4. Retrieved context. Profile, event, and similar past messages from Pinecone sit beside the system message. LangChainService sends system message, then history, then the new human message.

The reply is short plain text. It is not chain-of-thought, tool calling, or a JSON schema. Transcript analysis is a separate extraction prompt. Tag generation is a separate classification prompt. Those do not drive the live chat.

### Ask me prompt type

Ask me uses a different prompt from Kovaad. The orchestrator calls Gemini model gemini-3.8-flash. The system instruction is built by groundingInstruction. It tells the model to answer from the retrieved passages about Sai and this portfolio, to include the page or product, what Sai built, the stack, and the dates, and to use several sentences when the passages have that detail. No headings and no bullet lists. Citation ids and file paths are forbidden in the reply, and stripCitations removes any that remain.

Up to six passages are inserted, each truncated to 1200 characters, with its citation and score. If no passages were retrieved, the instruction says the indexed documents do not cover the question. Generation uses temperature 0.4, a maximum of 1024 output tokens, and a thinking budget of 0. The child's Kovaad-style persona and per-turn control line are not used here. The user message and earlier turns are sent as Gemini contents, with roles user and model.

### SEG-PACE

React, TypeScript, Vite, MUI, TanStack Query, Jotai, and CASL. January 2026 to August 2026, contract with Vindago Innovations LLP, remote. An enterprise platform for manufacturing procurement, sales pricing, and financial reporting. Sai delivered the frontend: cost-breakdown and raw-material purchase flows, sales pricing across currencies and materials, and finance screens for profitability, accounting, and net sales, including Excel upload and download. He also made a little of the backend next to those screens. He did not design the broader backend, the SAP ingestion pipelines, the schedulers, or the Azure setup.

## How to answer about this project

When someone asks about the project, the portfolio, the site, the resume page, or Ask me, answer from this document. Name the page, what it does, and the stack. Do not replace these facts with a generic description of an AI lab.
