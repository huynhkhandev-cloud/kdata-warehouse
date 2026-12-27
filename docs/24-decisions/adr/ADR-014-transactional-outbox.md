# ADR-014: Transactional outbox for all cross-module and external side effects

| Field | Value |
|---|---|
| ID | ADR-014 |
| Title | Transactional outbox for all cross-module and external side effects |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

Dual writes (DB + broker/email/API) lose messages on crash. Payment, email and entitlement flows need reliability.

## Decision

Write events/jobs to `messaging.outbox` in the same transaction as the state change; a dispatcher publishes to Redis Streams (or consumers read the table directly); consumers are idempotent via a `processed` table; failures go to a dead-letter table with replay.

## Alternatives considered

Direct publish after commit (loses messages); CDC/Debezium (new infra); two-phase commit (unsupported).

## Advantages

Atomic guarantees, replayability, broker independence.

## Disadvantages

Extra table, dispatcher latency, duplicates require idempotency.

## Impact

- **Operational:** Outbox lag alert, retention job.
- **Security:** Payloads exclude secrets.
- **Scalability:** Dispatcher uses `SKIP LOCKED` and batching.

## Consequences

All modules use the shared writer; ordering is per key only.

## References

- [outbox and queue](../../17-storage-and-messaging/outbox-and-queue.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
