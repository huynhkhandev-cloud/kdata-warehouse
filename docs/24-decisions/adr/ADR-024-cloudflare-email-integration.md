# ADR-024: Cloudflare Email Sending REST API from the shared worker

| Field | Value |
|---|---|
| ID | ADR-024 |
| Title | Cloudflare Email Sending REST API from the shared worker |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The brief requires Cloudflare email via REST from the backend worker with no separate email service. API facts verified [V].

## Decision

Email requests flow through the outbox to the worker, which renders templates and calls the REST endpoint with a scoped API token, records results, classifies errors and retries transient ones. HTTP success is treated as accepted, not delivered.

## Alternatives considered

SMTP provider (not requested); separate email microservice (explicitly excluded); synchronous send in request path (unreliable).

## Advantages

Simple, uses existing infrastructure, audited.

## Disadvantages

Delivery events unverified; duplicate risk on ambiguous failures.

## Impact

- **Operational:** Queue age and bounce alerts.
- **Security:** Token least-privilege; templates escape variables.
- **Scalability:** Rate-limited sends.

## Consequences

Outbound TLS strategy pending S2.

## References

- [Cloudflare email](../../16-integrations/cloudflare-email.md)
- [template engine](../../17-storage-and-messaging/email-template-engine.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
