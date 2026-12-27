# ADR-011: SQL-first ELT inside PostgreSQL with constrained templates

| Field | Value |
|---|---|
| ID | ADR-011 |
| Title | SQL-first ELT inside PostgreSQL with constrained templates |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

DAT's Databricks scripts (26 files, ~15k lines) did heavy Python/Spark transformations [V]. Spark/Databricks are Azure-managed dependencies to remove.

## Decision

Extraction and load in the worker (streaming into Bronze via COPY). Transformations are SQL models with a deliberately small template language (`ref()`, `param()` only), executed in PostgreSQL by the warehouse writer role. Python user code is out of scope. DuckDB considered later (S9).

## Alternatives considered

Spark replacement (heavy); dbt Core (Python runtime, but concepts adopted); arbitrary user Python (security and isolation burden).

## Advantages

Simple, auditable, push-down computation; lineage derivable from `ref()`.

## Disadvantages

Complex transformations limited to SQL capabilities; PG single-node limits.

## Impact

- **Operational:** Model runs observable as steps; timeouts.
- **Security:** No arbitrary code execution; writer role limited to workspace schemas.
- **Scalability:** Parallelism via concurrent steps within caps.

## Consequences

Template engine and its fuzzing are part of the security surface.

## References

- [execution and transformation](../../05-data-platform/execution-and-transformation.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
