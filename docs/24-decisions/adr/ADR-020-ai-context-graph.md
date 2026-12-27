# ADR-020: Relational metadata graph as AI context (no graph database)

| Field | Value |
|---|---|
| ID | ADR-020 |
| Title | Relational metadata graph as AI context (no graph database) |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

AI needs grounded schema, glossary, lineage and certification context, filtered by permissions.

## Decision

Use PostgreSQL entity/edge tables with recursive traversal and full-text search; optional pgvector retrieval after evaluation. Context builder applies the caller's permissions and excludes sensitive-tagged samples.

## Alternatives considered

Neo4j/graph DB (new infra); vector DB (new infra, unproven need); stuffing the whole schema into prompts (cost, leakage).

## Advantages

No new infrastructure; permissions applied in one place.

## Disadvantages

Traversal performance limits at huge graphs.

## Impact

- **Operational:** Projection rebuild job and lag metric.
- **Security:** Context never includes row data by default.
- **Scalability:** Index on edges; depth limits.

## Consequences

Embeddings remain **[U]**.

## References

- [metadata catalog](../../08-metadata-and-governance/metadata-catalog-and-lineage.md)
- [AI architecture](../../11-ai-platform/ai-architecture.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
