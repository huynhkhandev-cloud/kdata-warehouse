# ADR-002: Backend as a modular monolith with process roles

| Field | Value |
|---|---|
| ID | ADR-002 |
| Title | Backend as a modular monolith with process roles |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

A small team building a broad product on an immature language cannot afford many deployables and cross-service contracts. DAT's NestJS API was a ~50-module monolith that worked operationally [V].

## Decision

One Blood codebase and one executable, organized into modules with explicit dependency rules (see module catalog). Runtime roles `http`, `worker`, `scheduler` come from the same binary. Modules communicate through application interfaces and domain events (outbox), never by reaching into another module's tables or infrastructure.

## Alternatives considered

Microservices (premature, operational overhead, rejected by the brief); plain layered monolith without module rules (erodes into coupling); serverless functions (not self-managed, wrong fit).

## Advantages

Simple deployment and debugging; transactional consistency inside the operational DB; easy refactoring; extraction path is preserved by module boundaries.

## Disadvantages

Single failure/deploy unit for each role; build times grow; discipline needed for boundaries.

## Impact

- **Operational:** One image, role flag; horizontal replicas per role.
- **Security:** Smaller attack surface than many services; module-level permission grants in `package.blood`.
- **Scalability:** Scale roles independently; extract a module into a service later only with evidence.

## Consequences

Boundary lint in CI; module ownership; shared kernel kept tiny.

## References

- [modular architecture](../../04-system-architecture/modular-architecture.md)
- [backend architecture](../../13-backend/backend-architecture.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
