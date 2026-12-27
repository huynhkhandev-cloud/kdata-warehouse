# ADR-028: Usage metering consistency

| Field | Value |
|---|---|
| ID | ADR-028 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Usage drives enforcement, analytics and billing. Retries, crashes and duplicate messages are guaranteed in an outbox/at-least-once system.

## Problem

Avoid double counting and lost usage while keeping an authoritative, auditable ledger.

## Options considered

(1) Mutable counters only. (2) Events only, aggregated on read. (3) Synchronous counter+event in one transaction for enforcement plus asynchronous aggregation and nightly reconciliation (ledger wins).

## Decision

Option 3 with deterministic idempotency keys per operation (`email:{delivery}:accepted`, `ai:{request}:tokens`, `pipeline:{run}:start`), unique `(workspace_id, idempotency_key)`, append-only table, corrections as new events, explicit per-feature consumption policy table.

## Trade-offs

Two representations (counter and ledger) to keep consistent; partitioned unique constraint needs an idempotency ledger table.

## Security implications

Append-only grants, audit of corrections, no content in events.

## Operational implications

Aggregator lag metrics; reconciliation alerts; retention/partition jobs.

## Migration implications

Baseline meter schema from [usage metering](../../03-saas-foundation/usage-metering.md) extended with idempotency key, bucket link, user and provider fields.

## References

- [usage accounting rules](../../26-saas-commercial/02-policies/usage-accounting-rules.md)
- [metering](../../26-saas-commercial/01-domain-model/usage-metering.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
