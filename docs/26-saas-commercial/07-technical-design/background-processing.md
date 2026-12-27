# Background Processing for Commercial and Email Workloads

All work runs in the **existing shared backend roles** ([background processing](../../13-backend/background-processing.md), [ADR-037](../../24-decisions/adr/ADR-037-shared-background-processing-strategy.md)): `http`, `worker`, `scheduler` of the same binary. **No separate mail worker, no second queue framework.** Outbox → Redis Streams (or PG fallback) is the only transport; PostgreSQL is the source of truth for subscription, quota and delivery state. Redis is transport, never the ledger.

## Queues and consumers added

| Queue (existing framework) | Consumers (idempotent) | Notes |
|---|---|---|
| `email` | `email.delivery.requested` → deliver; `email.delivery.retry_due`; `email.provider_event.received` → reducer; `email.stats.rollup` | Rate-limited per connection and per platform provider; concurrency per workspace cap |
| `critical` | `payment.event.received` → match; `invoice.paid` → subscription/entitlement/email consumers; `entitlement.invalidate` | Highest priority |
| `metering` (new logical queue within the same framework) | `usage.event.recorded` → aggregate; `usage.reconcile` | Batchable |
| `ai` | `email.ai_template.generate` (only if async mode is used; default is synchronous request with timeout ≤ 60 s) | AI calls normally run in the `http` role via the provider abstraction; long jobs would use the queue with `waiting_quota` semantics |
| `maintenance` | retention purges, snapshot pruning, orphan sweeps | |

## Scheduler jobs (leader only; idempotent by natural keys)

| Job | Cadence | Idempotency key |
|---|---|---|
| `subscription.advance_states` | every minute | `(subscription_id, from_state, period_end)` guards |
| `billing.issue_renewal_invoices` | hourly | `(subscription_id, period_end)` |
| `billing.send_reminders` | hourly | `(invoice_id, kind)` |
| `buckets.roll` | every minute | unique `(workspace, bucket, period_start)` |
| `reservations.reap` | every 30 s | state guard |
| `email.retry_due` | every 10 s (also woken by NOTIFY) | delivery lease |
| `email.reservations.resolve_uncertain` | every 5 min | per reservation |
| `entitlements.expire_grants` | every minute | `(grant_id)` |
| `entitlements.repair_missing_context` | hourly | per workspace |
| `usage.sample_gauges` | hourly | `(workspace, gauge, hour)` |
| `usage.reconcile` | nightly | `(workspace, period)` |
| `payments.poll_since` / `daily_sweep` | 15 min / daily | provider event unique key |
| `workspace.provisioning.retry` | every minute | workspace id |
| `email.purge_retention` | daily | |
| `quota.notify` | event-driven + sweep | `(bucket, threshold)` unique |

## Execution semantics

- **Outbox in the same transaction** as the state change (delivery created, invoice paid, subscription transitions, entitlement changes).
- **Consumers idempotent** via `messaging.processed(consumer, message_id)` + domain-level unique keys.
- **Retry**: per-queue exponential backoff with jitter; classification transient vs permanent; permanent → dead letter with context.
- **Dead letters**: visible in platform console; replay re-enters the same consumer (idempotent).
- **Leases**: delivery rows, pipeline steps and concurrency slots use `lease_owner/lease_expires_at`; heartbeat extends; crash → lease expiry → recovery.
- **Delivery status transitions**: only through the reducer/state machine functions with guards.
- **Stuck-job recovery**: see [failure recovery](failure-recovery.md).
- **Observability**: metrics per queue/job (depth, age, duration, failures), trace ids from API request → outbox → consumer; audit trails for subscription, override, plan and payment actions.
- **Backpressure**: workers stop claiming when downstream (provider) circuit is open; email queue admission is limited by quotas at the API (upstream of the queue).

## Redis dependency boundaries

| Redis use | If Redis is down |
|---|---|
| Delivery of queue messages | Consumers poll PG outbox/delivery tables; slower, same semantics |
| Entitlement snapshot cache | Read PG |
| Rate counters (per-second provider rate) | In-process fallback |
| Bucket counters | **Not in Redis** — PostgreSQL only |

## Capacity notes **[A]**

Bucket row updates are the hot path: expected ≤ 200 reservations/s per busiest workspace; PostgreSQL row-level contention is acceptable; if a workspace needs more, split bucket rows by shard (`shard` column, allowance divided) — not implemented until measured (S1/S6 load tests).
