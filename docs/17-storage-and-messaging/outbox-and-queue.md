# Transactional Outbox and Queue

Guarantee: **a business state change and the message announcing it commit atomically**, and the message is delivered **at least once**; consumers are idempotent ([ADR-014](../24-decisions/adr/ADR-014-transactional-outbox.md), [ADR-013](../24-decisions/adr/ADR-013-redis-queue-technology.md)).

## Tables (operational DB, module `messaging`)

| Table | Columns (key ones) |
|---|---|
| `messaging.outbox` | `id` (ULID), `tenant_id`, `topic`, `key`, `payload jsonb`, `headers jsonb`, `created_at`, `available_at`, `dispatched_at`, `attempts`, `status` (`pending \| dispatched \| failed`), `schema_version` |
| `messaging.processed` | `consumer`, `message_id`, `processed_at`; PK (consumer, message_id) — consumer idempotency |
| `messaging.dead_letter` | original message, consumer, error class, attempts, first/last failure, resolution |
| `messaging.consumer_offset` (optional, PG fallback queue) | consumer, last id |

## Envelope

```json
{ "id": "01J...", "type": "invoice.paid", "version": 1, "tenant_id": "...", "workspace_id": "...",
  "occurred_at": "...", "actor": "user|system", "correlation_id": "...", "causation_id": "...", "data": { } }
```

Events carry identifiers and minimal facts, not secrets or large payloads. Types are registered per module; changes are additive within a version.

## Write path

```mermaid
sequenceDiagram
  participant UC as Use case
  participant PG as PostgreSQL
  participant D as Dispatcher (worker)
  participant R as Redis Streams
  participant C as Consumer (worker)
  UC->>PG: BEGIN; update aggregate; INSERT outbox; COMMIT
  loop every ~200 ms or on NOTIFY
    D->>PG: SELECT ... FROM outbox WHERE status='pending' AND available_at<=now() ORDER BY id FOR UPDATE SKIP LOCKED LIMIT n
    D->>R: XADD per message
    D->>PG: mark dispatched
  end
  C->>R: XREADGROUP
  C->>PG: BEGIN; check processed; do effect; INSERT processed; COMMIT
  C->>R: XACK
```

Dispatcher crash between `XADD` and `mark dispatched` produces a duplicate stream entry; consumers dedupe through `processed`. `LISTEN/NOTIFY` (supported by `pkg/pg` **[V]**) wakes the dispatcher immediately; polling is the safety net.

## Ordering

No global ordering. Per aggregate ordering is preserved by routing on `key` to a single stream partition (`queue:<topic>:<hash(key) mod N>`) with one consumer per partition at a time; consumers must still tolerate reordering after retries (use version numbers in events). Order-sensitive flows (subscription state) read current state from PG, not from event data.

## Retry, backoff, DLQ

Consumer errors are classified `transient` (retry with backoff, up to the queue policy) or `permanent` (straight to dead letter). Dead letters are visible and replayable from `/platform`. Retention: outbox rows dispatched > 7 days are deleted by maintenance; dead letters kept 90 days.

## Redis-free mode

If Redis is disabled, consumers read directly from `outbox` filtered by topic using `SKIP LOCKED` and mark completion in-row; throughput is lower but semantics are identical ([redis integration](../16-integrations/redis.md)).

## Use cases

Email requests, payment events, entitlement/cache invalidation, usage events, metadata projections, checkpoint mirroring, audit fan-out, webhook-triggered processing.

## Tests

Crash-injection tests (kill dispatcher/consumer at each step), duplicate delivery tests, ordering/reordering tests, Redis-outage drills ([testing](../20-testing/testing-strategy.md)).
