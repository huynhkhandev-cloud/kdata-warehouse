# ADR-013: Redis Streams for notification and cache; PostgreSQL remains durable

| Field | Value |
|---|---|
| ID | ADR-013 |
| Title | Redis Streams for notification and cache; PostgreSQL remains durable |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The brief requires Redis (Cloud or Docker). Blood's Redis client is raw-command, single-connection, TLS 1.3 only, without typed Streams [V].

## Decision

Use Redis Streams with consumer groups as the delivery channel fed by the PostgreSQL outbox, plus caches and counters. Durable job/run state stays in PostgreSQL. Provide a Redis-free fallback using PG polling/LISTEN-NOTIFY. Confirm via spike S4.

## Alternatives considered

Redis lists/BullMQ-style (no consumer groups semantics we need, Node-oriented); RabbitMQ/Kafka (new infra); PG-only queue (viable fallback, lower fan-out).

## Advantages

Low latency wakeups; standard ops; fallback exists.

## Disadvantages

Client wrapper effort; duplicate handling; Redis Cloud TLS compatibility unverified.

## Impact

- **Operational:** Monitor pending entries, memory, trim policy; `noeviction` for streams.
- **Security:** ACL user, TLS, no sensitive payloads.
- **Scalability:** Single instance suffices at target scale; cluster not supported by client.

## Consequences

Handlers must be idempotent.

## References

- [Redis integration](../../16-integrations/redis.md)
- [outbox and queue](../../17-storage-and-messaging/outbox-and-queue.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
