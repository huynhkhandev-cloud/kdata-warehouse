# ADR-016: Native semantic layer with governed metrics

| Field | Value |
|---|---|
| ID | ADR-016 |
| Title | Native semantic layer with governed metrics |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Dashboards, SQL users and AI need one definition of business metrics. dbt/MetricFlow and Cube-style semantic layers are references [recalled]. Blood has no PG parser [V].

## Decision

Implement structured semantic models, dimensions, measures and metrics stored as validated JSON, compiled to SQL by an in-house compiler, executed only via the gateway. Governance includes versions, certification, ownership and impact analysis. Row/column policies compiled into queries.

## Alternatives considered

Embed Cube or MetricFlow (separate runtimes); metrics only in dashboards (inconsistent); free SQL only (no governance).

## Advantages

Consistency, AI grounding, permission-aware compilation.

## Disadvantages

Compiler complexity (joins, fan-out).

## Impact

- **Operational:** Compile and cache metrics; golden tests.
- **Security:** Policies fail closed.
- **Scalability:** Pre-aggregation deferred.

## Consequences

Phase 2 deliverable; semi-additive measures later.

## References

- [semantic architecture](../../09-semantic-layer/semantic-architecture.md)
- [governance](../../09-semantic-layer/metric-governance-and-query-compilation.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
