# 17. Feature Priorities

Features are ranked using a simple weighted score against Principle 5 (Chapter 5): Cost savings, Time savings, Quality improvement, Context improvement, UX improvement — each worth 1 point, plus an "Adoption Blocker" flag for anything that gates the MVP being usable at all.

| Priority | Feature | Why |
|---|---|---|
| P0 (Adoption Blocker) | API proxy / gateway core | Nothing works without a request path |
| P0 | Token & cost estimation | Table stakes for any cost-conscious developer |
| P0 | Prompt compression (conservative) | Core value prop, low implementation risk |
| P0 | Exact-match + semantic cache | Highest ROI-per-engineering-hour optimization |
| P0 | Basic analytics dashboard | Without visible savings, the product cannot prove its own value |
| P1 | Document → Markdown, OCR, HTML cleaning | Needed before Memory/Retrieval are useful |
| P1 | Routing engine (rule-based, not learned) | High value, moderate complexity |
| P1 | Retrieval engine (vector search, chunked docs) | Unlocks the "200 PDF" story |
| P1 | Optimization Profiles (initial 3: Balanced, Max Savings, Max Accuracy) | Differentiator; moderate complexity |
| P2 | Persistent user/project memory (structured) | High value, higher complexity (needs the knowledge-graph groundwork) |
| P2 | Conversation compression for long threads | Valuable but only matters once usage is already high |
| P2 | Coding & Research specialized profiles | Refinement of P1's profile system |
| P3 | Learning Engine (adaptive thresholds/routing) | Requires usage data to exist first — cannot be built before the platform has users |
| P3 | Plugin system (Slack, Notion, GitHub, etc.) | High value but each connector is its own project; sequence after core is proven |
| P3 | Enterprise governance & policy engine | Needed for Elena's persona, not for MVP adoption by Priya/Dev personas |

---

# 18. Product Roadmap

**Architect's Note:** Consolidating your Version 0.1 → 2.0 roadmap with the Priority table above and adding target outcomes/exit criteria per phase — a roadmap without exit criteria is just a wish list.

```mermaid
timeline
    title Product Roadmap
    v0.1 Optimization Proxy : API proxy : Markdown conversion : Prompt compression : Token/cost estimation : Basic dashboard
    v0.5 Intelligent Gateway : Semantic cache : Rule-based routing : Retrieval engine : Optimization Profiles
    v1.0 Middleware Platform : Structured memory (knowledge graph) : Conversation compression : Learning engine v1 : Full analytics suite
    v2.0 AI Operating System : Plugin ecosystem : Enterprise governance : Teams & multi-tenant : Fine-tuned per-org optimization
```

| Phase | Goal | Exit Criteria (what proves we're ready for the next phase) |
|---|---|---|
| **v0.1 — Optimization Proxy** | Prove token/cost reduction is achievable with zero behavior change for the caller | A pilot user's measured spend drops ≥15% with no reported quality regression |
| **v0.5 — Intelligent Gateway** | Prove caching + routing compound the savings and retrieval solves the "big document" problem | Cache hit rate ≥30% on repeat-heavy workloads; retrieval demonstrably reduces context tokens ≥70% vs. naive full-document injection |
| **v1.0 — Middleware Platform** | Prove persistent memory improves answer quality/continuity, not just cost | User-reported or measured task-continuity improvement (e.g., fewer repeated explanations) across sessions |
| **v2.0 — AI Operating System** | Prove the platform can be the connective layer across a user's entire toolchain | ≥3 third-party connectors live; at least one enterprise customer running centralized governance |

---

# 19. MVP Scope

**In Scope (v0.1, per Chapter 18):**
- API proxy with OpenAI-compatible request/response schema
- Document → Markdown, OCR, HTML boilerplate cleaning
- Deduplication of repeated text within a request
- Token and cost estimation, pre-flight
- Conservative prompt compression (never touching code blocks or quoted text)
- Exact-match and semantic response caching
- A basic analytics dashboard (tokens saved, cost saved, cache hit rate)

**Explicitly Out of Scope for MVP:**
- Persistent structured memory / knowledge graph (v1.0)
- Learning Engine / adaptive thresholds (v1.0+, requires production usage data)
- Plugin ecosystem / third-party connectors (v2.0)
- Enterprise governance, RBAC, policy engine (v2.0)
- Conversation compression for very long threads (v0.5+)
- Fine-tuned, per-organization optimization (v2.0)

**Architect's Note:** The most important scope decision here is deferring the Learning Engine entirely out of MVP. Your original notes positioned it as Module 9 without sequencing — but a learning system requires a meaningful volume of real usage data to learn from. Building it before the platform has users is building a model with no training signal. This is why it appears only at P3 in Chapter 17 and only enters the roadmap at v1.0.

---

# 20. Future Scope

Beyond v2.0, three directions are worth naming now even though they are not architected in this document:

1. **Fine-tuned compression/routing models per organization** — once an enterprise customer has enough usage history, a small model could be trained specifically on their traffic patterns to outperform the general-purpose heuristics.
2. **Agent-native optimization** — as agentic workflows (multi-step, tool-using AI agents) become the dominant usage pattern, the platform's caching and routing engines will need agent-loop-aware primitives (e.g., caching intermediate tool-call results, not just final responses).
3. **Cross-user, privacy-preserving semantic cache pooling** — today's semantic cache design (Chapter 28) is strictly per-tenant for privacy reasons; a future opt-in mode could allow anonymized cache-sharing across users for genuinely generic queries (e.g., "explain CNNs"), multiplying cache hit rates industry-wide. This requires careful privacy engineering and is deliberately deferred.

---
