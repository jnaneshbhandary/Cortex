# 11. Target Users

The platform serves three primary user segments, each with a distinct entry point and value proposition.

| Segment | Entry Point | Primary Value |
|---|---|---|
| **Individual power users** | Browser extension / lightweight proxy in front of ChatGPT, Claude, etc. | Cost savings, persistent memory across tools, "it remembers my stuff" |
| **Developers / indie builders** | SDK / API endpoint dropped into their own application | Drop-in cost and latency reduction with no architecture change |
| **Companies / teams** | Enterprise gateway deployment, often self-hosted or VPC-isolated | Cost governance across the org, shared team memory/knowledge base, compliance and audit trail |

**Architect's Note:** Your original notes did not rank these segments. For the MVP (Chapter 19), the developer segment should be the primary go-to-market target, for a concrete reason: developers are the segment most able to adopt a middleware product with a single line of code change (swap the API base URL), most able to *feel* token/cost savings immediately in a bill they already watch closely, and most likely to become vocal technical advocates if the product works. Individual power users and enterprise teams are natural expansions of the same core technology but require, respectively, a polished consumer-facing extension (individual users) and compliance/governance tooling (enterprise) that should follow, not precede, a working core.

---

# 12. User Personas

**Architect's Note:** Personas were not present in your original notes. They are included here because every subsequent user story (Chapter 13) and every architecture decision that involves a UX tradeoff should be checkable against a specific persona's needs, not an abstract "the user."

### Persona 1 — Priya, Founding Engineer at an AI Startup
Priya's team has three LLM-powered features in production. Her Anthropic and OpenAI bill has tripled in six months as usage grew, and a non-trivial fraction of that spend is duplicate or near-duplicate requests from users asking common questions. She does not have time to build a caching layer, a router, or a memory system herself — she needs infrastructure she can adopt in an afternoon. She cares most about: **cost reduction with zero quality regression, fast integration, clear before/after metrics to show her CTO.**

### Persona 2 — Marcus, Independent Consultant Using AI Daily
Marcus works across ChatGPT, Claude, and Cursor throughout the day, on multiple client projects. He is constantly re-explaining project context because nothing carries over between tools or sessions. He cares most about: **not repeating himself, having his documents "just be there" when relevant, minimal setup.**

### Persona 3 — Elena, Head of Platform Engineering at a Mid-Size Enterprise
Elena's company has twelve teams independently calling various LLM APIs with no shared visibility into spend, no consistent caching, and growing compliance concerns about what data is being sent to which provider. She cares most about: **centralized cost governance, audit trails, data residency and security controls, the ability to enforce policy (e.g., "no PII to this provider") centrally rather than per-team.**

### Persona 4 — Dev, a Solo Developer Building an AI Coding Agent
Dev's agent makes hundreds of LLM calls per user session — planning calls, tool-use calls, code-generation calls, review calls. Many of these calls share enormous amounts of repeated context (the same codebase, the same file tree, the same system prompt). He cares most about: **aggressive prompt caching, code-safe compression that never touches actual code tokens, and low latency**, since agent loops are highly latency-sensitive.

---

# 13. User Stories

Organized by engine, so each story maps directly to the architecture in Chapters 21–35.

**Cost & Compression**
- As Priya, I want repeated or near-duplicate user questions to be served from cache so that I don't pay full inference cost for the same answer twice.
- As Priya, I want verbose system prompts and boilerplate to be automatically compressed so that my per-request token count drops without changing the model's behavior.

**Memory & Continuity**
- As Marcus, I want to upload a client's project brief once and have every future conversation about that client automatically aware of it, without re-uploading.
- As Marcus, I want to ask "what did we decide about the pricing model last week?" and get a correct answer pulled from memory, not a hallucinated guess.

**Routing**
- As Dev, I want simple, low-stakes calls in my agent loop (e.g., "is this a valid JSON response?") automatically routed to a cheap, fast model, while complex planning calls go to a frontier model — without me hand-coding the routing logic.

**Context Management**
- As Marcus, I want to reference a 200-page PDF I uploaded weeks ago and have the system retrieve only the relevant three pages, not force me to re-upload or blow my context window.

**Governance & Analytics**
- As Elena, I want a dashboard showing spend broken down by team, model, and request type, so I can identify which workflows are burning budget.
- As Elena, I want to enforce a policy that certain document types never leave our VPC or never get sent to a specific provider.

**Adaptive Behavior**
- As Dev, I want the system to recognize that my request contains a code block and never compress or paraphrase the code itself, only the surrounding natural-language explanation.

---

# 14. Functional Requirements

| ID | Requirement |
|---|---|
| FR-1 | The system shall accept requests in a format compatible with major LLM provider APIs (OpenAI-compatible schema as the baseline, per Chapter 44). |
| FR-2 | The system shall route each request to a provider/model chosen either explicitly by the caller or automatically by the Routing Engine. |
| FR-3 | The system shall check each incoming request against a semantic cache before forwarding to any LLM provider. |
| FR-4 | The system shall support ingestion of documents (PDF, DOCX, HTML, images via OCR, plain text, URLs) into a persistent, retrievable memory store. |
| FR-5 | The system shall retrieve only the most relevant portions of stored memory/documents for a given request, rather than injecting entire documents. |
| FR-6 | The system shall compress prompts and/or conversation history to reduce token count, subject to the active Optimization Profile. |
| FR-7 | The system shall classify incoming requests by task type (coding, research, creative, casual Q&A, agentic) to select an appropriate optimization pipeline. |
| FR-8 | The system shall record token counts, cost, latency, cache hit/miss status, and compression ratio for every request. |
| FR-9 | The system shall expose an analytics dashboard summarizing savings across configurable time windows. |
| FR-10 | The system shall allow every optimization engine (compression, caching, memory, routing) to be independently enabled or disabled, globally or per-request. |
| FR-11 | The system shall allow users to inspect, edit, export, and delete any stored memory. |
| FR-12 | The system shall support at least the profiles defined in Chapter 17 (Maximum Savings, Balanced, Maximum Accuracy, Coding, Research). |
| FR-13 | The system shall support connecting external data sources (Google Drive, Notion, Slack, GitHub, etc., per Chapter 46) for indexing without requiring manual file upload. |

---

# 15. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Performance | The optimization pipeline (cache check, compression, routing decision) shall add no more than ~50–100ms of overhead before the request reaches the LLM provider, excluding provider inference time itself. |
| NFR-2 | Availability | The gateway shall degrade gracefully — if any optimization engine fails (cache, memory, retrieval), the request shall still be forwarded to the LLM provider unmodified rather than blocked. |
| NFR-3 | Scalability | The system shall support horizontal scaling of stateless gateway nodes independently from stateful storage (vector DB, cache store, relational DB). |
| NFR-4 | Security | All stored documents, memory, and conversation content shall be encrypted at rest and in transit. |
| NFR-5 | Privacy | The system shall support strict tenant/user data isolation such that no memory or cache entry is ever retrievable across user boundaries. |
| NFR-6 | Data Portability | Users shall be able to export their full memory and conversation history in a portable, documented format at any time. |
| NFR-7 | Observability | Every request shall be traceable end-to-end (which engines fired, what decisions were made) for debugging and for the Analytics Engine. |
| NFR-8 | Provider Neutrality | No component of the core pipeline shall have a hard dependency on a specific LLM provider's proprietary API features. |
| NFR-9 | Cost Accuracy | Reported cost savings shall be computed from actual provider pricing tables, kept current, and shall never overstate savings. |

---

# 16. Complete Feature List

**Architect's Note:** Your original notes (Modules 1–10 in the raw discussion) are consolidated here with the "Engines" framing from your later revision (Phase 4), since the Engine framing is more architecturally coherent and avoids the module/engine terminology collision. Every module from your original list is preserved below, mapped to its owning engine.

| Engine | Features |
|---|---|
| **1. Input Processing** | Document → Markdown conversion · OCR · HTML cleaning / boilerplate removal · Deduplication of repeated text · Token & cost estimation pre-flight |
| **2. Optimization (Compression)** | Prompt compression · Prompt rewriting · Context pruning · Conversation compression / summarization (long-thread history reduction) · Output optimization (verbose-response shortening, prose-to-list conversion, repetition removal) |
| **3. Memory** | Conversation memory · User-level memory (preferences, facts) · Project memory · Document memory · Knowledge-graph-backed structured memory (upgrade from flat chat history) |
| **4. Retrieval** | Vector search · RAG pipeline · Semantic chunk retrieval (the "200 PDFs" scenario) · Relevance ranking |
| **5. Routing** | Task-based model routing (simple → cheap model, hard/coding → capable model, creative → provider best suited, vision → multimodal-capable model) · User-preference-respecting routing (only substitute when a cheaper equivalent is acceptable) |
| **6. Caching** | Semantic (fuzzy/similarity) cache · Exact-match response cache · Prompt-prefix cache · Document/embedding cache |
| **7. Analytics** | Token savings dashboard · Cost savings dashboard · Cache hit rate · Compression ratio · Latency delta · Estimated monthly savings projection |
| **8. Security & Governance** | Encryption at rest/in transit · User/tenant isolation · Role-based permissions · API key management · Local/self-hosted deployment mode · Policy enforcement (e.g., data-residency rules, provider allow/deny lists) |
| **Cross-cutting: Learning Engine** | Learns optimal cache similarity thresholds per user/workload · Learns which prompt types compress well · Learns best-performing model per task category over time · Learns most-accessed documents to prioritize in retrieval indexing |
| **Cross-cutting: Plugin System** | Connectors for Slack, Notion, GitHub, Google Drive, Dropbox, Confluence, Jira, Discord, OneDrive — indexed automatically rather than manually uploaded |
| **Cross-cutting: Optimization Profiles** | Maximum Savings · Balanced · Maximum Accuracy · Coding · Research (full detail in Chapter 17) |

This consolidated list is the canonical feature inventory referenced throughout the rest of this document. Chapter 17 prioritizes it; Chapters 21–41 architect it.

---
