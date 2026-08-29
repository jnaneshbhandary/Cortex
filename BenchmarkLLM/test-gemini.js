const API_KEY = process.env.GEMINI_API_KEY;

const ENCODER_MODEL = "gemini-3.5-flash-lite";
const MAIN_MODEL = "gemini-3.5-flash";
const DECODER_MODEL = "gemini-3.5-flash-lite";

if (!API_KEY) {
  console.error("ERROR: GEMINI_API_KEY is not set.");
  process.exit(1);
}

const USER_PROMPT = `
You are working on a production web application called Cortex, an AI-powered developer platform.

I need you to review the complete project context below and then produce a detailed technical implementation plan for the authentication, workspace, project, provider, optimization, cache, memory, document, analytics, and AI communication layers.

IMPORTANT REQUIREMENTS

1. The system must use a React + TypeScript + Vite frontend.
2. The backend uses Node.js and Express.
3. Authentication uses server-side sessions with HttpOnly cookies.
4. Passwords must use secure password hashing.
5. Users belong to workspaces.
6. Workspaces contain projects.
7. Projects contain providers, gateway API keys, optimization settings, cache, memory, documents, requests, and analytics.
8. Every project-scoped object must be isolated by workspace.
9. A user must never be able to access another workspace's project or data.
10. Provider API credentials must never be stored in plaintext.
11. The gateway must sit between applications and LLM providers.
12. Applications should be able to use the gateway with minimal code changes.
13. The gateway must support multiple LLM providers.
14. The gateway should eventually support OpenAI, Anthropic, Google, and local models.
15. The gateway should perform optimization before the main LLM call where worthwhile.
16. Optimization must never cost more than the savings it creates unless explicitly forced by the user.
17. The gateway should measure actual savings using a per-request counterfactual.
18. Optimization engines should fail open rather than blocking the request when an internal optimization component fails.
19. Maximum Accuracy must prioritize correctness over aggressive optimization.
20. Coding mode must preserve executable code exactly.
21. Research mode must preserve citations and source relationships.
22. The system must support exact caching.
23. The system must support semantic caching.
24. The system must support document retrieval.
25. The system must support persistent structured memory.
26. The system must support conversation compression.
27. The system must support output optimization.
28. The system must support analytics.
29. The system should eventually support third-party connectors such as GitHub, Google Drive, Slack, Notion, Jira, Confluence, Dropbox, Discord, and OneDrive.
30. Learning-based optimization should be deferred until sufficient production data exists.

PRODUCT ARCHITECTURE

The basic request flow is:

Application
→ Optimization Gateway
→ Request Analyzer
→ Cache
→ Memory
→ Retrieval
→ Input Optimization
→ Representation Translation
→ Model Routing
→ Main LLM
→ Output Representation
→ Decoder
→ Output
→ Analytics

CACHE

Cache should be checked before expensive processing.

Exact cache should detect identical requests.

Semantic cache should detect sufficiently similar requests.

Semantic cache may optionally pass a cached answer through a cheap adaptation model so the response fits the current request phrasing.

Cache entries need expiration rules because information can become stale.

Maximum Accuracy may bypass semantic caching when confidence is insufficient.

MEMORY

Memory should not be implemented as a flat chat log.

It should maintain durable structured facts such as:

User
→ works_on
→ Project X
→ uses
→ Technology Y

Memory must preserve provenance and allow facts to be queried based on relevance.

Memory should be isolated per workspace.

DOCUMENTS

Documents may come from:

PDF
DOCX
TXT
HTML
images
external data connectors

Document processing should include:

document parsing
Markdown conversion
HTML cleaning
OCR where required
chunking
deduplication
embedding
vector indexing

The gateway should retrieve only relevant document sections instead of sending complete document collections to the main model.

CONTEXT OPTIMIZATION

Input optimization may include:

- duplicate removal
- repeated instruction removal
- boilerplate removal
- context pruning
- prompt rewriting
- prompt compression
- token estimation
- cost estimation

Deterministic transformations should be preferred when they are sufficient.

A generative optimization model should only be used when it provides additional benefit.

SMART ROUTING

The router should classify tasks such as:

simple question
coding
reasoning
creative
research
vision
structured generation

It should select models based on capability, cost, latency, and optimization profile.

Users should be able to explicitly choose a model.

Maximum Accuracy and Coding must not silently replace explicit model choices.

OPTIMIZATION PROFILES

Maximum Savings:
Aggressive optimization focused on minimizing cost.

Balanced:
Moderate optimization with conservative thresholds.

Maximum Accuracy:
Minimal lossy optimization and stronger validation.

Coding:
Preserve source code exactly and optimize surrounding natural-language context.

Research:
Preserve citations, source fidelity, and evidence relationships.

AI COMMUNICATION LANGUAGE TRANSLATION

This is a major experimental part of the architecture.

The proposed pipeline is:

Original user prompt
→ cheap/small LLM encoder
→ token-efficient AI communication representation
→ main/powerful LLM
→ token-efficient AI communication representation
→ cheap/small LLM decoder
→ final user/application output

The representation may eventually use:

- compact structured language
- LLM communication languages
- task-specific representations
- domain-specific representations
- future latent/KV communication methods

The representation is not guaranteed to be better than natural language.

The system must choose whether to translate based on:

- expected main-model token savings
- encoder cost
- decoder cost
- latency
- semantic risk
- model compatibility

If the translation is not economically beneficial, bypass it.

If semantic confidence is low, bypass it.

The cheap encoder must preserve:

- user intent
- required output
- constraints
- important values
- code
- relationships
- conditions

The main model should be able to operate on the compact representation without requiring a huge explanatory prompt.

The decoder should reconstruct the requested output without requiring unnecessary duplication of the original user prompt.

MULTIMODAL OUTPUT

If the requested output is inherently multimodal, such as an image, audio, or video, the system should not force it through a textual communication language unnecessarily.

NATIVE OUTPUT

For code, JSON, SQL, XML, structured objects, and similar formats, the decoder must preserve the requested schema/syntax.

SECURITY

Every project-scoped resource must be authorized through:

authenticated session
→ authenticated workspace
→ project ownership
→ resource ownership

Client-supplied workspace IDs must not be trusted.

Provider credentials must be encrypted at rest.

Secrets must not appear in logs, URLs, analytics, errors, or frontend responses.

ANALYTICS

Every request should eventually capture:

original input tokens
optimized input tokens
main-model input tokens
main-model output tokens
encoder tokens
decoder tokens
total tokens
latency
optimization overhead
counterfactual cost
actual cost
net savings

The system must distinguish:

main-model token reduction

from:

overall pipeline savings

A transformation that reduces main-model tokens but increases total system cost is not considered successful.

CODING CONTEXT

The following code is representative of the application architecture:

Frontend:

React
TypeScript
Vite

Example API client:

const response = await fetch("/api/projects");
const data = await response.json();

Backend:

Express

Example protected endpoint:

app.get("/api/projects", requireAuth, async (req, res) => {
  const projects = await listProjects(req.auth.workspaceId);
  res.json({ projects });
});

Example project structure:

User
  ↓
Workspace
  ↓
Project
  ↓
Provider
  ↓
Optimization Configuration

Example optimization configuration:

{
  profile: "balanced",
  compression: true,
  semanticCache: true,
  contextPruning: true,
  translation: true
}

Example provider configuration:

{
  type: "openai",
  name: "OpenAI Production",
  status: "connected"
}

Example structured memory:

{
  entity: "Project X",
  relation: "uses",
  value: "PostgreSQL",
  confidence: 0.97
}

REQUEST EXAMPLE

User request:

"Analyze this Python authentication service, identify why users are intermittently logged out, compare the implementation against our architecture requirements, inspect the database session logic, and provide the exact files and code changes required to fix the problem. Preserve security requirements and do not change the public API."

The project context contains many additional documents, source files, requirements, architecture notes, historical discussions, duplicate instructions, and irrelevant sections.

The final answer should:

1. Identify the root cause.
2. Explain why it occurs.
3. Identify affected files.
4. Provide corrected code.
5. Preserve security requirements.
6. Provide validation/test steps.
7. State assumptions and uncertainty.
8. Avoid changing unrelated parts of the system.

DATABASE AND STORAGE

The eventual system may use:

Relational DB:
users
workspaces
projects
providers
sessions
structured memory
requests
analytics

Cache/KV:
exact cache
prompt prefix cache

Vector DB:
document embeddings
semantic cache
retrieval

Object storage:
uploaded source documents

OBSERVABILITY

The request inspector should eventually show:

Gateway
→ Cache
→ Memory
→ Retrieval
→ Compression
→ Encoder
→ Representation
→ Routing
→ Main LLM
→ Representation
→ Decoder
→ Output

For each stage the user should be able to inspect:

status
tokens
latency
reason applied/skipped
confidence
cost impact

FAILURE BEHAVIOR

If cache is unavailable:
continue without cache.

If memory is unavailable:
continue without memory.

If vector retrieval fails:
continue with reduced context.

If compression fails:
use original input.

If representation translation fails:
use original representation.

If decoder fails:
return the safest available main-model response or fallback path.

The optimization layer must never silently turn an internal optimization failure into an application outage.

TASK

Using ALL of the above context:

Produce a complete technical implementation plan for diagnosing a production authentication/session bug in this system.

The plan should:

- identify relevant architecture layers
- identify the likely root causes
- explain what data should be inspected
- specify exact files/modules that would likely change
- specify API/database changes
- specify frontend changes
- specify security considerations
- specify tests
- specify rollout/rollback considerations
- preserve all requirements above

Do not produce generic advice.

Treat the supplied context as the authoritative project requirements.


def calculate_total(items):
    total = 0
    for item in items:
        if item["price"] > 100:
            total += item["price"]
        return total
`;

async function callGemini(model, prompt, temperature = 0.1) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent` +
    `?key=${API_KEY}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        temperature,
        maxOutputTokens: 4096
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `${model} API error:\n${JSON.stringify(data, null, 2)}`
    );
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("") || "";

  return {
    text,
    usage: data?.usageMetadata || {}
  };
}

function number(value) {
  return typeof value === "number" ? value : 0;
}

function printUsage(label, usage) {
  console.log(`\n${label}`);
  console.log("------------------------------------------");
  console.log(
    "Input tokens:",
    usage.promptTokenCount ?? "unknown"
  );
  console.log(
    "Output tokens:",
    usage.candidatesTokenCount ?? "unknown"
  );
  console.log(
    "Total tokens:",
    usage.totalTokenCount ?? "unknown"
  );
}

function calculateSavings(original, optimized) {
  if (!original || original <= 0) return null;

  return ((original - optimized) / original) * 100;
}

async function directPath() {
  console.log("\n==========================================");
  console.log("PATH A — DIRECT");
  console.log("==========================================");

  console.log("\nSending original prompt directly to:");
  console.log(MAIN_MODEL);

  const result = await callGemini(
    MAIN_MODEL,
    `
Answer the following user request accurately.

USER REQUEST:
${USER_PROMPT}
`
  );

  printUsage("DIRECT MAIN MODEL USAGE", result.usage);

  console.log("\nDIRECT ANSWER");
  console.log("------------------------------------------");
  console.log(result.text);

  return result;
}

async function optimizedPath() {
  console.log("\n==========================================");
  console.log("PATH B — OPTIMIZED");
  console.log("==========================================");

  // ==========================================================
  // STEP 1 — ENCODER
  // ==========================================================

  console.log("\n[1/3] ENCODER");
  console.log(`Model: ${ENCODER_MODEL}`);

  const encoderPrompt = `
You are an AI communication encoder.

Your job is NOT to answer the user's request.

Convert the user's request into a compact structured representation
that another, more capable LLM can reliably understand.

Preserve ALL information required to correctly answer the request.

Preserve:

- task
- intent
- programming language
- important code
- constraints
- required output
- important values
- relationships
- conditions

Remove:

- politeness
- filler
- repetition
- unnecessary wording
- redundant natural-language phrasing

Do NOT solve the problem.

Do NOT add information that is not present.

Return ONLY the compact representation.

USER REQUEST:

${USER_PROMPT}
`;

  const encoder = await callGemini(
    ENCODER_MODEL,
    encoderPrompt
  );

  printUsage("ENCODER USAGE", encoder.usage);

  console.log("\nCOMPACT REPRESENTATION");
  console.log("------------------------------------------");
  console.log(encoder.text);

  // ==========================================================
  // STEP 2 — MAIN MODEL
  // ==========================================================

  console.log("\n[2/3] MAIN MODEL");
  console.log(`Model: ${MAIN_MODEL}`);

  const mainPrompt = `
You are the main reasoning model.

The following is a compact representation generated by
an AI communication encoder.

Use it as the authoritative representation of the user's request.

IMPORTANT:

- Infer only what is reasonably encoded.
- Preserve the user's requested output.
- Solve the actual task.
- Do not discuss the encoding process.
- Return your answer as a compact representation that can be
  reconstructed into the requested final answer.

COMPACT REPRESENTATION:

${encoder.text}

Return a structured compact response containing all information
needed for another model to reconstruct the final answer.
`;

  const main = await callGemini(
    MAIN_MODEL,
    mainPrompt
  );

  printUsage("MAIN MODEL USAGE", main.usage);

  console.log("\nMAIN MODEL COMPACT RESPONSE");
  console.log("------------------------------------------");
  console.log(main.text);

  // ==========================================================
  // STEP 3 — DECODER
  // ==========================================================

  console.log("\n[3/3] DECODER");
  console.log(`Model: ${DECODER_MODEL}`);

  const decoderPrompt = `
You are an AI communication decoder.

Reconstruct the final answer to the original user request.

The main model produced the following compact representation:

MAIN MODEL RESPONSE:
${main.text}

The original user request was:

${USER_PROMPT}

Return ONLY the final answer that should be shown to the user.

Important:

- Preserve the meaning of the main model response.
- Follow the original requested format.
- Include corrected code where requested.
- Do not mention this encoding/decoding pipeline.
- Do not mention token compression.
- Do not invent information.
`;

  const decoder = await callGemini(
    DECODER_MODEL,
    decoderPrompt
  );

  printUsage("DECODER USAGE", decoder.usage);

  console.log("\nFINAL DECODED ANSWER");
  console.log("------------------------------------------");
  console.log(decoder.text);

  return {
    encoder,
    main,
    decoder
  };
}

async function main() {
  console.log("==========================================");
  console.log(" AI COMMUNICATION PIPELINE BENCHMARK");
  console.log("==========================================");

  console.log("\nEncoder / Decoder:");
  console.log(ENCODER_MODEL);

  console.log("\nTemporary Main Model:");
  console.log(MAIN_MODEL);

  console.log("\n==========================================");
  console.log("ORIGINAL USER PROMPT");
  console.log("==========================================");
  console.log(USER_PROMPT.trim());

  const startDirect = Date.now();
  const direct = await directPath();
  const directLatency = Date.now() - startDirect;

  const startOptimized = Date.now();
  const optimized = await optimizedPath();
  const optimizedLatency = Date.now() - startOptimized;

  // ==========================================================
  // FINAL COMPARISON
  // ==========================================================

  const directInput = number(
    direct.usage.promptTokenCount
  );

  const directOutput = number(
    direct.usage.candidatesTokenCount
  );

  const directTotal = number(
    direct.usage.totalTokenCount
  );

  const encoderInput = number(
    optimized.encoder.usage.promptTokenCount
  );

  const encoderOutput = number(
    optimized.encoder.usage.candidatesTokenCount
  );

  const mainInput = number(
    optimized.main.usage.promptTokenCount
  );

  const mainOutput = number(
    optimized.main.usage.candidatesTokenCount
  );

  const decoderInput = number(
    optimized.decoder.usage.promptTokenCount
  );

  const decoderOutput = number(
    optimized.decoder.usage.candidatesTokenCount
  );

  const optimizedTotal =
    encoderInput +
    encoderOutput +
    mainInput +
    mainOutput +
    decoderInput +
    decoderOutput;

  const mainInputReduction = calculateSavings(
    directInput,
    mainInput
  );

  const totalTokenDifference =
    directTotal - optimizedTotal;

  const totalTokenReduction =
    directTotal > 0
      ? (totalTokenDifference / directTotal) * 100
      : null;

  console.log("\n\n==========================================");
  console.log(" FINAL BENCHMARK");
  console.log("==========================================");

  console.log("\nDIRECT PATH");
  console.log("------------------------------------------");
  console.log("Main model input:", directInput);
  console.log("Main model output:", directOutput);
  console.log("Total tokens:", directTotal);
  console.log("Latency:", directLatency, "ms");

  console.log("\nOPTIMIZED PATH");
  console.log("------------------------------------------");
  console.log("Encoder input:", encoderInput);
  console.log("Encoder output:", encoderOutput);
  console.log("Main model input:", mainInput);
  console.log("Main model output:", mainOutput);
  console.log("Decoder input:", decoderInput);
  console.log("Decoder output:", decoderOutput);
  console.log("Total tokens:", optimizedTotal);
  console.log("Latency:", optimizedLatency, "ms");

  console.log("\nMAIN MODEL INPUT REDUCTION");
  console.log("------------------------------------------");

  if (mainInputReduction !== null) {
    console.log(
      mainInputReduction.toFixed(2) + "%"
    );
  } else {
    console.log("Unable to calculate");
  }

  console.log("\nTOTAL TOKEN CHANGE");
  console.log("------------------------------------------");

  console.log(
    totalTokenDifference >= 0 ? "Tokens saved:" : "Extra tokens:",
    Math.abs(totalTokenDifference)
  );

  if (totalTokenReduction !== null) {
    console.log(
      "Overall reduction:",
      totalTokenReduction.toFixed(2) + "%"
    );
  }

  console.log("\nLATENCY");
  console.log("------------------------------------------");
  console.log("Direct:", directLatency, "ms");
  console.log("Optimized:", optimizedLatency, "ms");
  console.log(
    "Additional latency:",
    optimizedLatency - directLatency,
    "ms"
  );

  console.log("\n==========================================");
  console.log(" IMPORTANT");
  console.log("==========================================");

  console.log(`
This benchmark does NOT yet prove that the optimized
pipeline is cheaper.

Why?

Because token prices differ between input/output and
between models.

The next version of the benchmark should calculate:

Encoder cost
+ Main model cost
+ Decoder cost

versus:

Direct main-model cost

It should also perform an automated quality comparison.

For now, the most important measurements are:

1. Main-model input reduction
2. Total token overhead
3. Latency
4. Whether the final answer preserves the original intent
`);

  console.log("\n==========================================");
  console.log(" BENCHMARK COMPLETE");
  console.log("==========================================");
}

main().catch(error => {
  console.error("\nBENCHMARK FAILED");
  console.error(error.message);
  process.exit(1);
});