# ADR-017: Custom safe formula language compiled to SQL

| Field | Value |
|---|---|
| ID | ADR-017 |
| Title | Custom safe formula language compiled to SQL |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Users and AI need calculated fields without writing unsafe SQL. No PG parser exists in Blood [V].

## Decision

A small typed expression language with a function registry, recursive-descent parser, resolver scoped to permitted objects, type checker and dialect codegen producing bind parameters. No subqueries or user functions.

## Alternatives considered

Accept raw SQL snippets (unsafe); embed JS/Lua (execution risk); Excel-compatible full language (large surface).

## Advantages

Injection-proof by construction, explainable, portable.

## Disadvantages

Limited expressiveness; maintain function registry.

## Impact

- **Operational:** Fuzzing and parity tests in CI.
- **Security:** Depth/node limits, no I/O.
- **Scalability:** Compile time negligible.

## Consequences

Parser is a hot security surface; S7 includes fuzzing.

## References

- [formula engine](../../09-semantic-layer/formula-engine.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
