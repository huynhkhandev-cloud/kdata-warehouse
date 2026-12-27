# ADR-021: AI-generated SQL uses the same safe gateway, draft-only

| Field | Value |
|---|---|
| ID | ADR-021 |
| Title | AI-generated SQL uses the same safe gateway, draft-only |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

LLMs hallucinate and can be prompt-injected; direct DB access would break tenancy.

## Decision

AI never connects to PostgreSQL. It produces structured output validated by tokenizer rules and `EXPLAIN` on the caller's tier role and executes only through the gateway with `source=ai`, tighter limits and caller permissions. Prefer semantic queries over raw SQL. All outputs are drafts.

## Alternatives considered

Give AI a read-only DB account (bypasses policies); trust model output (unsafe); disable AI SQL (loses value).

## Advantages

Same guarantees as human queries; auditable.

## Disadvantages

Some valid queries rejected; extra latency for validation.

## Impact

- **Operational:** AI-specific metrics and kill switch.
- **Security:** Injection hygiene, no write tools, provider data policy documented.
- **Scalability:** Per-request budgets.

## Consequences

Evaluation thresholds are **[U]** until measured.

## References

- [query gateway](../../07-data-workspace/query-gateway.md)
- [AI workflows](../../11-ai-platform/ai-generation-workflows.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
