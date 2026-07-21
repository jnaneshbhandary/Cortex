# 21. High-Level Architecture

```mermaid
graph LR
    U[User / Application] -->|Request| GW[Optimization Gateway]
    GW --> ENGINES[Optimization Engines]
    ENGINES --> LLM[(LLM Providers:<br/>OpenAI / Anthropic / Google / Local)]
    LLM --> ENGINES
    ENGINES --> GW
    GW -->|Response| U
    ENGINES <--> STORE[(Memory / Cache / Vector Store)]
```

[Illustration: High-Level System Architecture — a simple three-box horizontal flow: "User/Application" on the left, a central "Optimization Gateway" box containing a smaller cluster of engine icons (compression, cache, memory, routing), and "LLM Providers" on the right as a set of provider logos. A bidirectional arrow loops from the Gateway down to a cylinder labeled "Persistent Store" to show that the gateway both reads from and writes to memory on every request.]

At the highest level, the platform is a single logical hop inserted between any AI application and any LLM provider. The application does not need to know that optimization is happening; it sends a request in a familiar schema and receives a response in the same schema, with cost/latency metadata attached.

---

# 22. Complete System Architecture

```mermaid
graph TB
    subgraph Client Layer
        A1[Web App / SDK]
        A2[Browser Extension]
        A3[Direct API Caller]
    end

    subgraph Gateway Layer
        GW[API Gateway / Auth / Rate Limiting]
    end

    subgraph Request Analyzer
        RA[Request Classifier:<br/>coding / research / creative / chat / agentic]
    end

    subgraph Optimization Layer
        CACHE[Caching Engine]
        MEM[Memory Engine]
        RET[Retrieval Engine]
        COMP[Compression Engine]
        ROUTE[Routing Engine]
    end

    subgraph Provider Layer
        P1[OpenAI]
        P2[Anthropic]
        P3[Google]
        P4[Local/Self-hosted]
    end

    subgraph Data Layer
        VDB[(Vector DB)]
        RDB[(Relational DB)]
        KV[(Cache Store / KV)]
        OBJ[(Object Storage: raw docs)]
    end

    subgraph Cross-Cutting
        ANALYTICS[Analytics Engine]
        LEARN[Learning Engine]
        SEC[Security & Policy Engine]
    end

    A1 & A2 & A3 --> GW
    GW --> RA
    RA --> CACHE
    CACHE -- miss --> MEM
    MEM --> RET
    RET --> COMP
    COMP --> ROUTE
    ROUTE --> P1 & P2 & P3 & P4
    P1 & P2 & P3 & P4 --> ANALYTICS
    CACHE -- hit --> ANALYTICS
    RET <--> VDB
    MEM <--> RDB
    CACHE <--> KV
    RA <--> OBJ
    ANALYTICS --> LEARN
    LEARN -.-> CACHE
    LEARN -.-> ROUTE
    LEARN -.-> COMP
    SEC -.-> GW
    SEC -.-> MEM
    SEC -.-> RET
```

This is the canonical system diagram referenced throughout the remaining chapters. Note the dotted lines from the Learning Engine back into Caching, Routing, and Compression — this represents the feedback loop described in Chapter 9's Learning Engine notes: the platform tunes its own thresholds based on observed outcomes rather than requiring manual configuration.

---

# 23. Internal Modules

| Module | Responsibility | Owning Engine |
|---|---|---|
| Ingestion Service | Accepts uploaded documents/URLs, runs OCR/HTML-cleaning/Markdown conversion | Input Processing |
| Chunking Service | Splits documents into retrieval-appropriate chunks with overlap | Retrieval |
| Embedding Service | Generates vector embeddings for chunks, queries, and cache keys | Retrieval + Caching |
| Cache Lookup Service | Computes similarity against cached embeddings, applies threshold | Caching |
| Memory Writer | Extracts durable facts from conversations and writes to structured memory | Memory |
| Memory Reader | Retrieves relevant memory for injection into a request | Memory |
| Compression Service | Applies prompt/context/conversation compression per active profile | Optimization |
| Classifier Service | Labels incoming request by task type | Request Analyzer |
| Router | Selects provider/model based on classification + user preference + profile | Routing |
| Provider Adapter (×N) | Translates the platform's internal schema to/from each provider's native API | Provider Layer |
| Metering Service | Records tokens, cost, latency, cache status per request | Analytics |
| Policy Engine | Enforces data-residency, provider allow/deny, and access-control rules | Security |

---

# 24. Engine Architecture

Each of the eight engines from Chapter 16 is architected as an independently deployable service communicating over an internal API, so that any engine can be disabled, scaled independently, or replaced without affecting the others (Principle 4, Chapter 5).

```mermaid
graph LR
    subgraph "Engine Contract (applies to all 8 engines)"
        IN[Input: normalized request + context] --> PROC[Engine-specific processing]
        PROC --> OUT[Output: modified request/response + metadata]
        PROC -.on failure.-> PASS[Pass-through unmodified]
    end
```

**Architect's Note:** This uniform "engine contract" is the single most important architectural pattern in the document. Every engine must implement the same three behaviors: (1) accept a normalized input, (2) either transform it or explicitly decline to, and (3) on any internal failure, pass the request through unmodified rather than blocking it. This directly implements NFR-2 (graceful degradation, Chapter 15) and makes the system's reliability independent of any single engine's maturity — a newly launched, less-tested engine (e.g., Learning Engine at P3) can be deployed into production traffic with far lower risk.

---

# 25. Request Lifecycle

```mermaid
sequenceDiagram
    participant App as Client Application
    participant GW as Gateway
    participant RA as Request Analyzer
    participant Cache as Caching Engine
    participant Mem as Memory Engine
    participant Ret as Retrieval Engine
    participant Comp as Compression Engine
    participant Route as Routing Engine
    participant LLM as LLM Provider
    participant An as Analytics

    App->>GW: Request (prompt, files, params)
    GW->>RA: Classify request
    RA-->>GW: task_type, active_profile
    GW->>Cache: Check semantic/exact cache
    alt Cache Hit
        Cache-->>GW: Cached response
        GW->>An: Log cache hit, tokens/cost saved
        GW-->>App: Return cached response
    else Cache Miss
        Cache-->>GW: Miss
        GW->>Mem: Retrieve relevant memory
        Mem-->>GW: Relevant facts/context
        GW->>Ret: Retrieve relevant document chunks
        Ret-->>GW: Relevant chunks
        GW->>Comp: Compress prompt + context per profile
        Comp-->>GW: Optimized prompt
        GW->>Route: Select model/provider
        Route-->>GW: Chosen provider+model
        GW->>LLM: Forward optimized request
        LLM-->>GW: Response
        GW->>Cache: Write response to cache
        GW->>Mem: Extract & write durable facts
        GW->>An: Log tokens, cost, latency, compression ratio
        GW-->>App: Return response
    end
```

This sequence diagram is the reference implementation of the pipeline order. Note that cache is checked *first*, before memory retrieval or compression run at all — this ordering matters for performance: a cache hit should short-circuit the entire rest of the pipeline, since there is no reason to retrieve documents or compress a prompt whose answer is already known.

---

# 26. Data Flow

```mermaid
flowchart TD
    RawDoc[Raw Document Upload] --> Ingest[Ingestion: OCR/HTML-clean/Markdown]
    Ingest --> Chunk[Chunking]
    Chunk --> Embed[Embedding Generation]
    Embed --> VDBWrite[(Write to Vector DB)]
    Embed --> ObjWrite[(Write raw file to Object Storage)]

    UserMsg[User Message] --> ClassifyFlow[Classification]
    ClassifyFlow --> CacheCheck{Cache Check}
    CacheCheck -->|Hit| ServeCache[Serve Cached Response]
    CacheCheck -->|Miss| RetrieveFlow[Retrieve Relevant Chunks + Memory]
    VDBWrite -.-> RetrieveFlow
    RetrieveFlow --> CompressFlow[Compress/Assemble Final Prompt]
    CompressFlow --> RouteFlow[Route to Model]
    RouteFlow --> ProviderCall[Provider API Call]
    ProviderCall --> ExtractFacts[Extract Durable Facts]
    ExtractFacts --> MemWrite[(Write to Memory/Knowledge Graph)]
    ProviderCall --> CacheWrite[(Write Response to Cache)]
    ProviderCall --> ResponseOut[Return Response to User]
```

Two independent flows converge in this diagram: the **document ingestion flow** (top), which can happen asynchronously at any time a user uploads or connects a data source, and the **request flow** (bottom), which happens synchronously on every message. The vector DB written by ingestion is read by retrieval during the request flow — the dotted line marks this as an asynchronous producer/synchronous consumer relationship, an important detail for the storage design in Chapter 47.

---

# 27. Memory System

**Purpose:** Move beyond flat conversation history to a structured, queryable representation of what the platform knows about a user, their projects, and their documents.

**Architect's Note — the knowledge graph decision:** Your original notes proposed moving from flat "Conversation → Think" storage to a knowledge graph. This is the right instinct and is preserved here, but it's worth being explicit about *why*, since "knowledge graph" is a term that gets used loosely. A flat conversation log answers "what was said." A knowledge graph answers "what is true" — it lets the system store `(User) --works_on--> (Project X) --uses--> (Technology Y)` as durable, queryable facts that survive far past the conversation that generated them, and that can be retrieved by *relevance to a new question* rather than by *recency in a chat log*. This is what makes memory retrieval precise instead of "dump the last 20 messages and hope."

### Memory Architecture Diagram

```mermaid
graph TB
    subgraph "Memory Types"
        CM[Conversation Memory:<br/>rolling summary of a thread]
        UM[User Memory:<br/>preferences, recurring facts]
        PM[Project Memory:<br/>goals, decisions, constraints]
        DM[Document Memory:<br/>indexed files, URLs]
    end

    subgraph "Storage"
        KG[(Knowledge Graph:<br/>entities + relationships)]
        VDB2[(Vector Store:<br/>embeddings for semantic recall)]
        REL[(Relational Store:<br/>structured facts, timestamps, provenance)]
    end

    CM --> KG
    UM --> KG
    PM --> KG
    DM --> KG
    KG --> VDB2
    KG --> REL

    QUERY[Incoming Request] --> RETRIEVE[Memory Retrieval:<br/>entity match + semantic search]
    VDB2 --> RETRIEVE
    REL --> RETRIEVE
    RETRIEVE --> INJECT[Inject only relevant facts into prompt]
```

[Illustration: Memory Architecture — four labeled input streams (Conversation, User, Project, Document memory) flowing into a central graph structure visualized as connected nodes and edges (e.g., a "Project X" node connected to a "Deadline" node and a "Technology Stack" node), which in turn feeds two downstream stores: a vector index for fuzzy/semantic recall and a relational store for exact structured facts. A separate retrieval path shows a new incoming question being matched against the graph and only the relevant subgraph being pulled out.]

### How It Works Internally

1. **Extraction:** After each LLM response, a lightweight extraction pass (using a small, cheap model) identifies durable facts worth remembering — e.g., "User's project uses PostgreSQL," "Deadline is March 3rd" — and discards ephemeral conversational content.
2. **Writing:** Extracted facts are written as entities and relationships into the knowledge graph, with provenance (which conversation, which timestamp) preserved for auditability and for the user-facing "why does it know this" inspector required by Principle 3 (Chapter 4).
3. **Retrieval:** On a new request, the Memory Reader performs both an entity-match lookup (does this request mention a known project/person/document?) and a semantic search (does this request relate conceptually to something stored, even without exact name matches), merging both result sets.
4. **Injection:** Only the top-ranked relevant facts are injected into the outgoing prompt — never the entire memory store — which is what keeps memory a token-cost asset rather than a token-cost liability.

**Failure Cases & Recovery:** If the extraction pass fails or times out, the conversation proceeds normally with no memory write — no user-facing failure, per the engine contract in Chapter 24. If the knowledge graph store is temporarily unavailable at query time, the Memory Reader returns an empty result set rather than blocking the request, and the request proceeds with the Retrieval Engine's document-level context alone.

**Storage Requirements:** A graph-capable store (see Chapter 47 for the specific technology decision) plus a vector index for the semantic-search half of retrieval. Both must support per-tenant isolation at the storage layer, not merely at the query layer, per NFR-5.

---
