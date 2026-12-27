# AI Generation Workflows

Each workflow is a fixed pipeline: **retrieve → generate → validate → (repair once) → present as draft**.

## 1. Natural language → SQL

1. Intent check: classify as analytical read; refuse requests to modify data/schema.
2. Retrieve context for visible datasets (Gold first; Silver only if the user has that tier).
3. Model produces a JSON object `{sql, explanation, assumptions[], referenced_relations[]}`.
4. **Validate**: gateway validator rules, `EXPLAIN` through the user's tier role (a relation not accessible fails), compare `referenced_relations` with the plan, enforce `LIMIT`.
5. **Dry run** (optional, default on for ≤ small cost): execute with reduced limits (e.g. 100 rows, 10 s) so the user sees a preview.
6. Show SQL, explanation, assumptions, preview; user may edit and run via the SQL workspace. Prefer the semantic path: if the question maps to certified metrics, generate a **semantic query** instead of raw SQL (more reliable, policy-aware).

## 2. Natural language → semantic query / chart

Model selects metrics/dimensions/filters from the retrieved definitions; output is a semantic query JSON plus a chart type from the [registry](../10-analytics-and-bi/chart-registry.md). The compiler resolves it; unknown names are validation errors (no free text accepted). The system resolves vague terms through glossary synonyms and asks a clarifying question when ambiguity is above a threshold rather than guessing.

## 3. Natural language → dashboard

1. Plan: model proposes a title, pages and a list of widgets (each a semantic query + chart type + position hints) for a stated goal.
2. Each widget is validated individually (compile + dry-run counts); failing widgets are dropped with a reason shown, never fabricated.
3. Layout is produced by a deterministic layout function from widget sizes/types, not by the model.
4. Result is saved as a **draft dashboard version** flagged `ai_generated`; the user reviews, edits, publishes.

## 4. Natural language → formula

Model returns formula text in the [formula language](../09-semantic-layer/formula-engine.md). Pipeline: parse → resolve → type check → explain in English → preview on sample query. On parse errors, one repair round with the structured error. Never emits SQL.

## 5. Assistive extras (later)

Describe a dataset/metric (draft descriptions), explain a query, suggest quality tests, summarize a dashboard. All drafts.

## Guardrails common to all

| Guardrail | Detail |
|---|---|
| Structured outputs | JSON schema–constrained responses; free text outside the schema is ignored |
| Allow-lists | Relations, columns, functions come from retrieved context and the function registry |
| Limits | Max tokens, max retries (1), max widgets (default 12), time budget |
| Permission re-check | Every produced reference is re-authorized at validation and again at execution |
| Prompt-injection hygiene | Data-derived text quoted and labeled; instruction hierarchy in system prompt; outputs validated structurally so injected text cannot add capabilities |
| No exfiltration channels | The model has no network or file tools; results shown only to the requesting user |
| Logging | Request, entity ids, validation outcomes, user accept/reject feedback |
| Quotas | Per-user and per-workspace limits from entitlements |

## UX contract

Always show: "AI-generated draft". Show what was used and what was assumed. Provide "regenerate", "edit manually" and "report incorrect" actions; feedback feeds the evaluation set after review.
