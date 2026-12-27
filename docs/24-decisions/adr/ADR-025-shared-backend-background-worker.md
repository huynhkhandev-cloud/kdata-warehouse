# ADR-025: One shared backend worker role for all background work

| Field | Value |
|---|---|
| ID | ADR-025 |
| Title | One shared backend worker role for all background work |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Email, outbox dispatch, ingestion, exports and billing jobs all need background execution; the brief prohibits a separate email worker service.

## Decision

All background work runs in `kdata --role=worker` processes (same binary), consuming queues with per-queue concurrency and fairness. Specialized scaling is by configuration (queue subsets per replica), not separate codebases.

## Alternatives considered

Dedicated services per concern (operational sprawl); in-process threads in `http` (coupling, restarts affect users).

## Advantages

Fewer deployables, shared code, simple ops.

## Disadvantages

Noisy-neighbor risk across queue types; mitigated by queue concurrency limits.

## Impact

- **Operational:** Per-queue metrics; ability to run replicas pinned to queues.
- **Security:** Worker credentials broader than http; tenant scoping enforced in code.
- **Scalability:** Horizontal scaling.

## Consequences

Resource isolation relies on limits and optional queue pinning.

## References

- [background processing](../../13-backend/background-processing.md)
- [Cloudflare email](../../16-integrations/cloudflare-email.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
