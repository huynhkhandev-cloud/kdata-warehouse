# ADR-031: Email provider abstraction

| Field | Value |
|---|---|
| ID | ADR-031 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Tenants must choose Cloudflare, Postmark, SMTP or a generic HTTP provider; providers differ materially in events, auth, limits and idempotency.

## Problem

Add providers without changing domain logic, without pretending they are identical.

## Options considered

(1) Direct calls per provider in use cases. (2) Lowest-common-denominator interface. (3) Port with explicit capability flags, tri-state send outcomes (`Accepted/Rejected/NotSent/Uncertain`) and error classes; adapters per provider.

## Decision

Option 3 with a catalogue of provider definitions and a documented capability matrix; generic HTTP provider restricted by mapping DSL and SSRF policy; SMTP adapter pending spike S11.

## Trade-offs

Outcome taxonomy requires careful adapter implementation; capability branching in UI.

## Security implications

Adapter-level SSRF/TLS rules; secrets only through SecretStore.

## Operational implications

Contract-test suite gates new adapters; provider health tracked per connection.

## Migration implications

Replaces the single-provider assumption in [cloudflare-email](../../16-integrations/cloudflare-email.md) (now one adapter and the platform default).

## References

- [provider abstraction](../../26-saas-commercial/04-email-management/provider-abstraction.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
