# ADR-006: PostgreSQL as the analytical warehouse

| Field | Value |
|---|---|
| ID | ADR-006 |
| Title | PostgreSQL as the analytical warehouse |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The brief mandates a PostgreSQL warehouse with Bronze/Silver/Gold. DAT's earlier Synapse→PostgreSQL migration scripts and `no-cloud-network` test show PostgreSQL feasibility for its scale [V].

## Decision

A separate PostgreSQL warehouse database (or cluster) with per-workspace schemas by layer, `_ctl`/`_sys` control schemas, tier roles, SQL-first ELT executed inside PostgreSQL, and bulk loading through COPY. DuckDB is deferred (S9).

## Alternatives considered

ClickHouse/DuckDB/Trino (better scans, but extra engines and no Blood drivers; contradicts brief); Parquet lakehouse on files (needs object storage, rejected).

## Advantages

Single technology; strong SQL and isolation features; transactional loads with atomic checkpoints.

## Disadvantages

Row-store limits on very large scans; vacuum/bloat management; scale ceiling per node.

## Impact

- **Operational:** Capacity monitoring, partitioning, tuned `work_mem`/temp limits, BRIN/partial indexes in models.
- **Security:** Role/schema privileges as the isolation base.
- **Scalability:** Vertical scale, tenant promotion to dedicated DB, partitioned large tables; performance claims unproven until load tests.

## Consequences

Heavy analytics customers may outgrow it; Phase 4 considers DuckDB or an additional engine.

## References

- [PostgreSQL warehouse](../../06-warehouse/postgresql-warehouse.md)
- [medallion layers](../../06-warehouse/medallion-layers.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
