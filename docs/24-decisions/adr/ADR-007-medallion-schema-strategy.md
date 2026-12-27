# ADR-007: Medallion layers as schemas per workspace

| Field | Value |
|---|---|
| ID | ADR-007 |
| Title | Medallion layers as schemas per workspace |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

DAT used Bronze/Silver/Gold zones with CDC-based Silver merges and soft deletes [V]. The new platform must expose layers consistently and enforce permissions per layer.

## Decision

Schemas `w_<wid>_bronze`, `w_<wid>_silver`, `w_<wid>_gold` plus `_ctl`/`_sys`. Bronze is append-only raw with load metadata; Silver is typed, deduplicated, soft-delete aware; Gold is business-modeled, consumed by the semantic layer. Layer access is permission-controlled.

## Alternatives considered

Table-name prefixes in one schema (weak privilege boundaries); database per layer (heavy); views-only gold (no materialization control).

## Advantages

Clear boundaries, standard privilege model, explainable lineage.

## Disadvantages

Many schemas (see S10).

## Impact

- **Operational:** Schema manager automates DDL and drift handling.
- **Security:** Layer-specific roles limit exposure of raw data.
- **Scalability:** Schema count scales with workspaces; promotion path exists.

## Consequences

Dataset naming rules and catalog required.

## References

- [medallion layers](../../06-warehouse/medallion-layers.md)
- [schema management](../../06-warehouse/schema-management.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
