# ADR-037: Shared background-processing strategy for commercial and email workloads

| Field | Value |
|---|---|
| ID | ADR-037 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Email delivery, usage aggregation, renewals, quota notifications and AI jobs need reliable background execution; the brief forbids a separate mail worker and competing frameworks.

## Problem

Reuse the existing worker/scheduler/outbox/queue architecture without making Redis authoritative.

## Options considered

(1) Dedicated email service/worker. (2) New queue framework for metering. (3) Extend ADR-025/ADR-014/ADR-013: new queues and scheduler jobs in the same binary and framework.

## Decision

Option 3: queues `email`, `critical`, `metering`, `ai`, `maintenance` with idempotent consumers, leases and DLQ; scheduler jobs listed in [background processing](../../26-saas-commercial/07-technical-design/background-processing.md); PostgreSQL authoritative for subscription, quota and delivery state; Redis transport and cache only.

## Trade-offs

Noisy-neighbor risk within worker processes (mitigated by queue concurrency and optional queue pinning).

## Security implications

Workers hold broader credentials; tenant context rebuilt from DB rows.

## Operational implications

Per-queue metrics and alerts; documented recovery jobs.

## Migration implications

No new deployables.

## References

- [background processing](../../26-saas-commercial/07-technical-design/background-processing.md)
- [ADR-025](ADR-025-shared-backend-background-worker.md)
- [ADR-014](ADR-014-transactional-outbox.md)
- [ADR-013](ADR-013-redis-queue-technology.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
