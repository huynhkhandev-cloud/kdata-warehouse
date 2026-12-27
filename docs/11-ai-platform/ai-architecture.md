# AI Platform Architecture

AI in KData is an **assistive, metadata-grounded, draft-only** capability. It runs with the caller's permissions, goes through the same gateways as humans, and never publishes or mutates anything without a human action ([ADR-020](../24-decisions/adr/ADR-020-ai-context-graph.md), [ADR-021](../24-decisions/adr/ADR-021-ai-sql-security.md)).

## Components

```mermaid
flowchart LR
  U[User request] --> O[AI orchestrator]
  O --> CB[Context builder]
  CB --> META[(Metadata graph + glossary + semantic defs)]
  CB --> PF[Permission filter]
  O --> PR[Provider adapter]
  PR --> LLM[(LLM provider)]
  O --> VAL[Validators: SQL, formula, dashboard schema]
  VAL --> GW[Query gateway]
  O --> LOG[(AI interaction log + usage)]
```

| Component | Responsibility |
|---|---|
| Orchestrator | Runs a fixed workflow per task type (not an open-ended autonomous agent); bounds steps, tokens, time |
| Context builder | Retrieves only entities the caller may see; ranks by lexical match, glossary synonyms, certification, usage, optional embeddings; builds a compact schema prompt |
| Provider adapter | Interface `complete(messages, tools?, schema?) → result`; one adapter per provider; HTTP via Blood `pkg/http` (client refuses cleartext and private IPs **[V]**); provider choice is **[U]** and tenant-configurable (bring-your-own key) in a later phase |
| Validators | Parse/validate every artifact before display (see [workflows](ai-generation-workflows.md)) |
| Interaction log | Prompt hash, context entity ids, model, tokens, latency, outcome, user feedback; prompt/response text stored per workspace retention policy (default off for response bodies **[R]**) |

## Grounding and context

The prompt context contains: workspace glossary, certified metrics first, semantic models with column names/types/descriptions, relationships, sample values **only for columns tagged safe** (never sensitive-tagged), current dashboard/query when editing. No row data is sent by default. A workspace flag `ai.allow_sample_values` is off by default.

Retrieval is by (1) exact/synonym match, (2) full-text, (3) graph neighborhood expansion (joined models, parent metrics). Embedding retrieval via pgvector is optional and **[U]** pending evaluation; the system must work without it. Context size is capped, and the prompt records which entities were included for auditing.

## Principles

| Principle | Enforcement |
|---|---|
| Caller's permissions | Context and execution use the user's AccessContext |
| Same gateway | AI-originated SQL executes only via the gateway with `source = ai`, usually with stricter limits (lower timeout/rows) |
| Draft-only | Outputs are proposals; saving/publishing needs explicit user action and fires normal audit |
| No hidden writes | AI tools exposed to the model are read-only (search metadata, validate, dry-run compile); there is no tool that executes DDL/DML |
| Treat data as untrusted | Metadata text (descriptions, names, values) is placed in clearly delimited context sections; model output is never executed as instructions; prompt-injection through column descriptions is a modeled threat ([threat model](../19-security/threat-model.md)) |
| Transparency | UI shows which entities were used, the generated artifact, validation status, and a confidence/limitations note |
| Cost control | Metered by entitlement (`ai.requests`, tokens); per-request caps; circuit breaker on provider failures |
| Privacy | Provider receives schema/metadata only; DPAs and regional options are a commercial/legal item **[U]**; tenants can disable AI entirely |

## Evaluation

A versioned evaluation set per task type (question → expected metric/dimension/SQL result or accepted equivalents) runs in CI against the configured provider (not in every PR; nightly/on prompt change). Metrics: execution-match rate, schema-hallucination rate (must be 0 after validation), refusal correctness on unsafe prompts. Acceptance thresholds are **[U]** until measured; no accuracy claims are made in product copy before that.

## Failure modes

Provider timeout/error → clear message and no partial writes; validation failure → one automatic repair attempt with the validator error, then surface to user; budget exceeded → entitlement message; empty context (no accessible models) → guidance rather than guessing.
