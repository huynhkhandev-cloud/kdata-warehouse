# ADR-027: Quota and bucket accounting model

| Field | Value |
|---|---|
| ID | ADR-027 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Quotas include periodic allowances (emails), gauges (connections), rates and prepaid packs; the brief forbids a single generic `limit` and requires correctness under concurrency.

## Problem

Choose a model that is atomic, auditable, supports varied reset policies and partial commits (AI tokens), and recovers from crashes.

## Options considered

(1) Redis counters (fast, not durable/authoritative). (2) Count events on each check (`SUM`; slow, racy). (3) PostgreSQL bucket rows with guarded atomic updates, reservations and an event ledger, reconciled nightly. (4) Distributed token service — unnecessary.

## Decision

Option 3: `resource_bucket` + `bucket_allocation` + `usage_reservation`, update guarded by `consumed+reserved+n <= allowance`; commit writes the usage event in the same transaction; gauges use advisory-lock counting; dimension kinds `switch/limit/bucket/rate/set/config` separated; reset/rollover per policy.

## Trade-offs

Hot-row contention for very busy workspaces (sharding option deferred); reservation lifecycle adds states to manage; drift possible but detected by reconciliation.

## Security implications

Quota state only mutable via gate functions; no UPDATE grants for tenants; corrections audited.

## Operational implications

Reaper, roller and reconciliation jobs; metrics on reserved age and drift.

## Migration implications

Greenfield for buckets; the earlier Redis-counter hint in [usage metering](../../03-saas-foundation/usage-metering.md) is superseded (Redis is cache only).

## References

- [quota and bucket model](../../26-saas-commercial/01-domain-model/quota-and-bucket-model.md)
- [concurrency tests](../../26-saas-commercial/08-testing/quota-concurrency-tests.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
