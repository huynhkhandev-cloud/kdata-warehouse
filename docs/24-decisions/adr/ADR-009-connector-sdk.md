# ADR-009: Connector SDK with a stable contract and conformance suite

| Field | Value |
|---|---|
| ID | ADR-009 |
| Title | Connector SDK with a stable contract and conformance suite |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

DAT had 11 linked services and many ad hoc extraction scripts with watermark inconsistencies (only 1 of 19 Finance sources had a verified `UpdateDate`) [V]. Blood lacks SQL Server/MySQL drivers [V].

## Decision

Define a connector contract (spec, check, discover, read with state, types mapping, cancel). Built-in connectors are in-process packages; future connectors may run as out-of-process workers speaking the same protocol. Every connector must pass the shared conformance suite. Incremental strategy is declared per stream and validated, never assumed.

## Alternatives considered

Embed Airbyte/Meltano connectors (heavy runtimes, licensing/ops); fully ad hoc scripts per source (DAT debt).

## Advantages

Consistency, testability, safe extension path.

## Disadvantages

Initial connector set small; protocol design effort.

## Impact

- **Operational:** Connector versions tracked and enable/disable per plan.
- **Security:** No third-party code in-process in MVP; secrets via references.
- **Scalability:** Out-of-process path allows scaling and isolation later.

## Consequences

G1 limits Phase 1 sources to PostgreSQL, files, REST.

## References

- [connector framework](../../05-data-platform/connector-framework.md)
- [testing](../../20-testing/testing-strategy.md#connector-contract-tests)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
