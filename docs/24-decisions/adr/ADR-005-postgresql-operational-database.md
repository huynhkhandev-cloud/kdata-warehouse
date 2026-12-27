# ADR-005: PostgreSQL for the operational database, separate from the warehouse

| Field | Value |
|---|---|
| ID | ADR-005 |
| Title | PostgreSQL for the operational database, separate from the warehouse |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The platform needs transactional state for identity, orchestration, billing, metadata and messaging. DAT used Azure SQL/Synapse for data and its own stores for the API [V].

## Decision

A dedicated PostgreSQL database (`kdata_ops`) with one schema per module, forward-only migrations, RLS as defense-in-depth, partitioning for append-heavy tables. It never holds customer warehouse data.

## Alternatives considered

Same DB/cluster for both (risk of noisy neighbor and privilege confusion); MySQL/SQL Server (weaker fit, no Blood drivers [V]); embedded SQLite (no multi-node).

## Advantages

One mature engine across ops and warehouse; `pkg/pg` exists [V] with SCRAM, COPY, LISTEN/NOTIFY; simple backups.

## Disadvantages

Operational and warehouse clusters to run; connection budgeting.

## Impact

- **Operational:** PITR backups, autovacuum tuning, retention jobs.
- **Security:** Role separation; app role without DDL; audit table append-only.
- **Scalability:** Vertical first; read replicas later; partitioning.

## Consequences

Migration runner and conventions are in-house (G9).

## References

- [operational database](../../18-database/operational-database.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
