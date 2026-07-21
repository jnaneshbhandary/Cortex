# 28. Caching System

**Purpose:** Avoid paying for inference the platform has effectively already performed.

### Cache Flow Diagram

```mermaid
flowchart TD
    Req[Incoming Request] --> Embed2[Generate Query Embedding]
    Embed2 --> Search[Similarity Search vs Cached Embeddings]
    Search --> Thresh{Similarity ≥ Threshold?}
    Thresh -->|Yes, e.g. 95%+| Adapt[Small Model Adapts Wording to Current Phrasing]
    Adapt --> Return1[Return Adapted Cached Response]
    Thresh -->|No| ExactCheck{Exact Prompt Match?}
    ExactCheck -->|Yes| Return2[Return Exact Cached Response]
    ExactCheck -->|No| Miss[Cache Miss → Forward to LLM]
    Miss --> Store[Store New Response + Embedding in Cache]
```

Four cache layers, from cheapest/fastest to most powerful:

| Layer | Mechanism | Example |
|---|---|---|
| **Prompt-prefix cache** | Exact-match on the leading portion of a prompt (e.g., a shared system prompt) | Provider-native caching, wrapped and normalized across providers |
| **Exact response cache** | Exact-match on the full normalized prompt | Identical repeated question, byte-for-byte |
| **Semantic cache** | Embedding similarity above a tunable threshold | "How do I train a CNN?" ≈ "What's the process for training a convolutional neural net?" |
| **Document/embedding cache** | Reuse of previously computed chunk embeddings so re-uploaded or re-referenced documents are not re-embedded | Same PDF referenced across two separate projects |

**Algorithm for the semantic layer:** query → embed → approximate-nearest-neighbor search against the cache's vector index → if top result similarity ≥ threshold (default conservative value, tuned per Chapter 9's Learning Engine over time), pass the cached response and the new query to a small, cheap model whose only job is to adapt wording/phrasing to match the current question's framing, without regenerating the substance of the answer.

**Why this two-step (cache-then-adapt) matters:** A naive semantic cache returns the cached answer verbatim, which can feel jarring if phrasing doesn't match the new question. The adaptation step, using a small/cheap model rather than the original large model, preserves nearly all of the cost savings (the adaptation call is far cheaper than full inference) while producing a response that reads as freshly generated.

**Drawbacks & Tradeoffs:** Semantic caching carries real risk of returning a stale or subtly wrong answer if the similarity threshold is too permissive, or if the underlying facts have changed since the cached response was generated (e.g., caching an answer about "the latest version of X" is dangerous). **Mitigation:** time-boxed cache TTLs that vary by content volatility class (a coding-syntax answer can be cached far longer than a "current events" answer), and the Maximum Accuracy profile (Chapter 17) bypasses semantic cache entirely, falling back to exact-match only.

**Failure Cases:** Vector index unavailable → skip semantic layer, fall through to exact-match, fall through to LLM call. Never block on cache infrastructure.

---

# 29. Prompt Optimization Engine

**Purpose:** Rewrite prompts to be shorter and clearer without changing their meaning or the model's resulting behavior.

**How it works:** A lightweight rewriting pass (small model) identifies redundant phrasing, filler language, and unnecessarily verbose instructions, and produces a semantically equivalent but shorter version. This is distinct from Compression (Chapter 30) in that it operates on the *user's own prompt text*, not on surrounding context or conversation history.

**Inputs:** Raw user prompt, active Optimization Profile.
**Outputs:** Rewritten prompt, a diff/confidence score indicating how much was changed.
**Failure Case:** If the rewriting model's confidence in meaning-preservation is below a safety threshold, the engine returns the original, unmodified prompt rather than risk altering intent — directly implementing Principle 1 (Chapter 5).

---

# 30. Compression Engine

**Purpose:** Reduce token count across the full assembled context (system prompt, retrieved documents, memory, conversation history) — the highest-leverage engine in the platform, since context often dwarfs the user's own prompt in token count.

```mermaid
flowchart LR
    Assembled[Assembled Context:<br/>system prompt + memory + retrieved chunks + history] --> Classify2{Content Type?}
    Classify2 -->|Code block| Preserve[Preserve Exactly — Never Compress]
    Classify2 -->|Quoted/legal text| Preserve
    Classify2 -->|Natural language explanation| Compress2[Apply Compression]
    Compress2 --> Ratio{Compression Ratio vs Profile Target}
    Ratio -->|Within bounds| Output1[Use Compressed Version]
    Ratio -->|Quality risk detected| Output2[Fall Back to Original]
    Preserve --> Reassemble[Reassemble Final Context]
    Output1 --> Reassemble
    Output2 --> Reassemble
```

**Algorithms involved:** Extractive summarization for conversation history (keep the sentences that carry factual weight, drop filler); abstractive rewriting for verbose natural-language sections, using a small model constrained to preserve named entities, numbers, and instructions verbatim.

**Critical rule (Coding profile, Chapter 17):** Code blocks, and quoted/legal text under the Research and legal-adjacent profiles, are never passed through compression — they are identified during classification and routed around the compression step entirely, then reassembled verbatim. This directly answers your original note: *"Coding: Preserve code blocks exactly, compress only natural language."*

**Performance Considerations:** Compression itself costs a small amount of latency and a small model-inference cost; the engine must track its own ROI (tokens saved vs. tokens spent compressing) and can disable itself automatically for very short contexts where compression overhead would exceed savings.

---

# 31. Routing Engine

**Purpose:** Select the most appropriate model/provider for each request.

```mermaid
flowchart TD
    Start[Classified Request] --> UserPref{User specified a model?}
    UserPref -->|Yes, and profile = Balanced/Savings| CheapCheck{Is a cheaper model demonstrably equivalent for this task type?}
    UserPref -->|Yes, and profile = Max Accuracy| Respect[Respect User Choice Exactly]
    CheapCheck -->|Yes| Suggest[Route to cheaper equivalent]
    CheapCheck -->|No| Respect
    UserPref -->|No model specified| TaskRoute{Task Type}
    TaskRoute -->|Simple Q&A| Cheap[Small/Fast Model]
    TaskRoute -->|Coding| CodeModel[Coding-strong Model]
    TaskRoute -->|Creative writing| CreativeModel[Creative-strong Model]
    TaskRoute -->|Vision/multimodal| VisionModel[Multimodal-capable Model]
    TaskRoute -->|Complex reasoning| Frontier[Frontier Model]
```

**Architect's Note:** Your original notes specified fixed provider assignments per task (e.g., "Coding → Claude," "Creative → GPT"). This document intentionally generalizes those into *capability categories* rather than hard-coded provider names, because provider strengths shift over model releases; hard-coding a specific provider into the architecture would require an architecture change every time a new model ships. The Routing Engine instead maintains a regularly-updated capability scoring table (which providers/models currently lead on which task categories), which is exactly the kind of table the Learning Engine (Chapter 9) can help keep current based on observed outcome quality.

**Respecting user choice:** Per your original note, when a user has explicitly selected a model, the router only overrides that choice under the Maximum Savings or Balanced profiles, and only when a cheaper model is judged demonstrably equivalent for that specific task category — never for Maximum Accuracy or Coding profiles, and never silently without it being visible in the analytics/response metadata.

---

# 32. Context Management Engine

**Purpose:** Own the assembly of the final context window sent to the model — the orchestration layer that decides what combination of memory, retrieved chunks, and history actually gets included, and in what order, within the token budget of the active profile.

```mermaid
sequenceDiagram
    participant CM as Context Manager
    participant Mem as Memory Engine
    participant Ret as Retrieval Engine
    participant Comp as Compression Engine
    participant Budget as Token Budget Tracker

    CM->>Budget: What's my token budget for this request?
    Budget-->>CM: N tokens available
    CM->>Mem: Get top-ranked memory facts
    Mem-->>CM: Facts + relevance scores
    CM->>Ret: Get top-ranked document chunks
    Ret-->>CM: Chunks + relevance scores
    CM->>CM: Merge-rank all candidates by relevance
    CM->>CM: Greedily fill budget with highest-relevance items
    CM->>Comp: Compress remaining low-priority items if any room left
    Comp-->>CM: Compressed additions
    CM->>CM: Assemble final ordered context
```

**Context Management Lifecycle:** unlike the Retrieval and Memory engines, which each independently rank their own candidates, the Context Manager is the engine that performs the *final* cross-source ranking and greedy budget-fill — a document chunk and a memory fact compete for the same token budget, and the Context Manager is the sole authority on that tradeoff. This separation of concerns (retrieval ranks within its domain, memory ranks within its domain, context management ranks across domains) keeps each engine simple while still producing a globally coherent final prompt.

---

# 33. Retrieval Engine

**Purpose:** Solve the "200 PDFs" problem — never send an entire document corpus with every request; send only what's relevant.

```mermaid
flowchart TD
    Docs[Indexed Documents] --> ChunkIt[Chunked at ingestion time,<br/>~200-500 tokens/chunk with overlap]
    ChunkIt --> EmbedIt[Each chunk embedded]
    EmbedIt --> IndexIt[(Vector Index)]

    Query2[Incoming Query] --> EmbedQuery[Embed Query]
    EmbedQuery --> ANN[Approximate Nearest Neighbor Search]
    IndexIt --> ANN
    ANN --> TopK[Top-K Candidate Chunks]
    TopK --> Rerank[Re-rank by relevance<br/>+ recency + source priority]
    Rerank --> Final[Final chunk set → Context Manager]
```

**Algorithms:** Standard chunking with configurable overlap to avoid splitting relevant context across chunk boundaries; embedding via a dedicated embedding model (decoupled from the generation model, per Provider Independence, Principle 3); approximate nearest-neighbor search (e.g., HNSW-class indexing) for sub-linear query time at scale; an optional re-ranking pass using a cross-encoder or lightweight LLM call for the top candidates, since embedding similarity alone is a noisy relevance signal.

**Storage Requirements:** Vector index scales with total indexed content across all users — this is the single largest storage growth driver in the platform and is the primary input to the capacity planning in Chapter 39 (Scalability Plan).

**Failure Cases:** Index unavailable → Context Manager proceeds with memory-only context and flags degraded mode in response metadata; embedding service timeout on a new document → ingestion job retried with backoff, document marked "indexing" in the meantime so it doesn't silently appear queryable when it isn't.

---

# 34. Document Processing Engine

**Purpose:** Turn arbitrary uploaded material into clean, retrievable text before it ever reaches chunking/embedding.

| Sub-component | Function |
|---|---|
| Format Detector | Identifies file type (PDF, DOCX, HTML, image, plain text) |
| OCR Module | Extracts text from scanned/image-based PDFs and images |
| HTML Cleaner | Strips navigation, ads, boilerplate from web-sourced content, keeping only substantive text |
| Markdown Normalizer | Converts all inputs to a consistent internal Markdown representation, preserving structure (headings, tables, lists) that matters for downstream chunking quality |
| Deduplicator | Detects and collapses near-identical repeated text blocks (common in scraped or copy-pasted content) |

**Why Markdown as the internal representation:** structure-preserving but token-lean — far cheaper than preserving original DOCX/HTML markup, while still giving the Chunking Service enough structural signal (headings, lists) to produce semantically coherent chunks rather than arbitrary character-count splits.

---

# 35. Analytics Engine

**Purpose:** Make savings and system behavior visible and provable — the engine that turns every other engine's internal decisions into evidence.

```mermaid
graph TB
    subgraph "Metering (per-request)"
        T1[Tokens: input/output, pre and post optimization]
        T2[Cost: actual vs. counterfactual unoptimized cost]
        T3[Latency: total, and per-engine breakdown]
        T4[Cache status: hit/miss, layer]
        T5[Compression ratio applied]
        T6[Model/provider selected + routing reason]
    end

    T1 & T2 & T3 & T4 & T5 & T6 --> Agg[Aggregation Service]
    Agg --> Dash[Dashboard:<br/>Today's Savings, Tokens Saved,<br/>Cache Hit %, Compression Ratio,<br/>Latency Delta, Monthly Projection]
    Agg --> LearnFeed[Feed to Learning Engine]
```

[Illustration: Analytics Dashboard — a clean card-based layout matching your original notes: "Today's Savings: $4.32," "Tokens Saved: 1.4M," "Cache Hits: 61%," "Compression Ratio: 78%," "Latency: -35%," "Estimated Monthly Savings: $184," each in its own card with a small trend sparkline, above a request-level log table that lets a user drill into any individual request to see exactly which engines fired and what they changed.]

**Counterfactual cost calculation:** the "savings" figure requires computing what the request *would have cost* unoptimized (full context, no cache, default model) versus what it *actually* cost — this counterfactual must be computed and stored per-request (NFR-9, Chapter 15: reported savings must never overstate reality), not estimated in aggregate after the fact, or the numbers become unfalsifiable and erode exactly the trust this product depends on with a technical audience.

---
