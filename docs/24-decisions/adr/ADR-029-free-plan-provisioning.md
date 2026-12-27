# ADR-029: Free-plan provisioning at workspace creation

| Field | Value |
|---|---|
| ID | ADR-029 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Brief: every new workspace automatically gets the Free plan, usable without payment, never without entitlement context.

## Problem

Guarantee atomicity between workspace creation and commercial context although warehouse provisioning touches another database.

## Options considered

(1) Create workspace then assign plan asynchronously (window without context). (2) Single local transaction for all operational-DB rows plus idempotent asynchronous warehouse provisioning. (3) Saga with compensation.

## Decision

Option 2: one transaction creates workspace (`provisioning`), owner membership, Free subscription pinned to the current Free version, snapshot, buckets and default settings; warehouse provisioning via outbox with retries; a repair job reprovisions missing contexts idempotently.

## Trade-offs

Provisioning transaction touches several modules (via ports in one unit of work), increasing coupling at the composition level.

## Security implications

No payment data needed; abuse controls (ownership limit, rate limits, verification).

## Operational implications

Stuck-provisioning alerts; repair job; metrics on time to active.

## Migration implications

Existing workspace-creation flow gains the subscription steps; backfill job creates Free subscriptions for pre-existing workspaces (none exist yet).

## References

- [Free plan policy](../../26-saas-commercial/02-policies/free-plan-policy.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
