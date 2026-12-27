# Background Processing

Single binary, three roles ([ADR-012](../24-decisions/adr/ADR-012-scheduler-and-worker-deployment-model.md), [ADR-025](../24-decisions/adr/ADR-025-shared-backend-background-worker.md)). Email sending, outbox dispatch, ingestion, transformations, exports, billing jobs and webhook processing all run in the **shared backend worker**; there is no separate email worker service.

## Roles

| Role | Does | Scale |
|---|---|---|
| `http` | API, webhooks (verify + persist + enqueue only), SSE | horizontal, stateless |
| `worker` | Consumes job streams, executes tasks, dispatches outbox, sends email | horizontal; concurrency per queue configured |
| `scheduler` | Evaluates schedules, creates runs, billing timers, lease/stuck-run recovery | leader-elected (PostgreSQL advisory lock); standby replicas idle |
| `all` | Dev/small install | 1 |

## Work sources

```mermaid
flowchart LR
  TX[Business transaction] -->|same txn| OB[(outbox)]
  OB --> D[Outbox dispatcher in worker]
  D --> RS[(Redis Streams)]
  RS --> W[Worker consumers]
  S[Scheduler] --> RUNS[(run/step tables in PG)]
  RUNS --> W
  W --> PGS[(PG: state of truth)]
```

- **Outbox → Redis Streams** carries notifications and jobs (email, webhook processing, cache invalidation, usage events). Redis is a delivery accelerator; PG keeps durable state, so a Redis loss triggers a re-drive from the outbox ([ADR-013](../24-decisions/adr/ADR-013-redis-queue-technology.md), [ADR-014](../24-decisions/adr/ADR-014-transactional-outbox.md)).
- **Pipeline steps** are claimed from PG with lease columns (`FOR UPDATE SKIP LOCKED`, `lease_owner`, `lease_expires_at`) following the DAT pattern ([orchestration](../05-data-platform/orchestration-engine.md)); Redis only wakes workers.

## Queues

| Queue | Examples | Concurrency | Retry |
|---|---|---|---|
| `critical` | payment webhook processing, entitlement changes | high priority | exponential, max 10 |
| `email` | verification, invoices, reminders | rate-limited to provider limits | 5 attempts, classified errors ([cloudflare-email](../16-integrations/cloudflare-email.md)) |
| `pipeline` | step execution | per-workspace cap from entitlement | per step policy |
| `export` | CSV/Parquet exports | low | 3 |
| `maintenance` | retention, cleanup, projection rebuild | 1–2 | 3 |

Fairness: per-workspace concurrency tokens prevent one tenant starving others; weighted fair dequeue by tier.

## Reliability semantics

| Property | Mechanism |
|---|---|
| At-least-once | Ack after successful side effect; XAUTOCLAIM-style reclaim of idle pending entries (via raw Redis commands, spike S4) |
| Idempotent handlers | Every job has a natural idempotency key; handlers check/record in `messaging.processed(job_key)` inside the effect's transaction |
| Poison messages | After max attempts → `dead_letter` table; visible in platform admin with replay |
| Visibility timeout | Lease/idle thresholds per queue; long jobs heartbeat |
| Graceful shutdown | Stop claiming, finish or release leases, flush outbox acks |
| Backpressure | Queue depth metrics; admission limits; email rate limiter |
| Time | Schedules use UTC with workspace time zone conversion; catch-up policy borrowed from DAT (bounded window, per-tick cap) |

## Scheduler

Leader holds `pg_try_advisory_lock(<constant>)` on a dedicated connection; losing the connection loses leadership; standbys retry. All schedule evaluation is idempotent (unique `(schedule_id, scheduled_for)` run key) so a double leader window is harmless. `pkg/schedule` supplies cron and backoff primitives **[V]**.

## Recovery

On startup and periodically: requeue expired leases, re-drive undispatched outbox rows, reconcile Redis stream pending entries with PG state, mark runs `NeedsAttention` after policy thresholds ([DAT recovery policy as baseline](../01-discovery/dat-architecture-analysis.md)).

## Observability

Metrics: queue depth/age, job duration, retries, dead letters, lease expiries, leader changes, outbox lag. Alerts defined in [deployment and operations](../21-devops/deployment-and-operations.md).
