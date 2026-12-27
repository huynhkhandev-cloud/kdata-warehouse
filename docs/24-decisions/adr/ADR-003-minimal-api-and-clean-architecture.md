# ADR-003: Minimal API style with Clean Architecture layers per module

| Field | Value |
|---|---|
| ID | ADR-003 |
| Title | Minimal API style with Clean Architecture layers per module |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The brief asks for Minimal API and Clean Architecture. Blood supports `service`/`layer` and effects (`needs`/`fails`/`provide`) and `@derive(http.Api)` [V], which suit ports and adapters.

## Decision

Each module has `domain`, `application`, `infrastructure`, `interface` layers. Endpoints are small handler functions registered per module (no controller hierarchies). Application code declares needed services; infrastructure layers provide them in the composition root. Domain stays pure.

## Alternatives considered

Transaction-script handlers calling SQL directly (faster initially, untestable, leaks tenancy rules); full DDD with heavy event sourcing (unjustified complexity).

## Advantages

Testable use cases, replaceable adapters, consistent structure that AI-assisted coding can follow.

## Disadvantages

More files and mapping code; risk of ceremony for simple CRUD.

## Impact

- **Operational:** Uniform logging/metrics in middleware.
- **Security:** Authorization and validation at consistent points.
- **Scalability:** Neutral.

## Consequences

CRUD-heavy modules may collapse application and interface thinly but keep the layer rule.

## References

- [backend architecture](../../13-backend/backend-architecture.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
