# ADR-034: Email delivery idempotency and fallback

| Field | Value |
|---|---|
| ID | ADR-034 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

No verified provider offers an idempotency key; ambiguous outcomes (timeouts) are inevitable; fallback can duplicate mail or bypass quotas.

## Problem

Prevent accidental duplicates and double charging while allowing resilience.

## Options considered

(1) Always retry/fallback on any failure (duplicates). (2) Never fall back (fragile). (3) Outcome-typed attempts, one reservation per logical delivery, fallback only when non-acceptance is provable, explicit opt-in duplicate-risk policy per category.

## Decision

Option 3: `email_delivery` with caller idempotency key, attempts table, `NotSent`/definitive rejections allow fallback, `Uncertain` resolved by lookup/events/timeout, `allow_duplicate_risk` off by default and audited; provider health with circuit breaker; per-connection limits respected.

## Trade-offs

Some emails will be delayed rather than risk duplicates; uncertain reservations briefly hold quota.

## Security implications

Prevents quota bypass; audit for risk acceptance.

## Operational implications

Uncertain-backlog metrics, recovery jobs.

## Migration implications

Supersedes the 'rare duplicates accepted' remark in [cloudflare-email](../../16-integrations/cloudflare-email.md).

## References

- [routing and fallback](../../26-saas-commercial/04-email-management/email-routing-and-fallback.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
