# ADR-019: Versioned JSON document persistence with relational dependency index

| Field | Value |
|---|---|
| ID | ADR-019 |
| Title | Versioned JSON document persistence with relational dependency index |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Dashboards are hierarchical and evolve; they also need impact analysis and sharing.

## Decision

Store a validated JSON document per immutable version in `dashboard_version`, with `dashboard_dependency` and sharing tables for queries. Migrations are pure functions between schema versions.

## Alternatives considered

Fully normalized widget tables (heavy migrations); opaque blobs without dependencies (no lineage).

## Advantages

Easy versioning, export/import, AI-friendly format.

## Disadvantages

JSON validation discipline required.

## Impact

- **Operational:** Backfill dependencies on schema migration.
- **Security:** Server rebuilds queries from the stored document.
- **Scalability:** Documents are small (<1 MB cap).

## Consequences

Co-editing deferred.

## References

- [dashboard schema](../../10-analytics-and-bi/dashboard-schema-and-runtime.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
