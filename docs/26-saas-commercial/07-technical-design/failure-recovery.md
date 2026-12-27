# Failure Recovery

Principle: every multi-step operation has a durable state in PostgreSQL, an idempotency key, and a periodic repair job. Redis loss, worker crashes and restarts must never lose or double-count consumption (acceptance #21).

## Scenarios

| # | Failure | Detection | Recovery | Invariant preserved |
|---|---|---|---|---|
| 1 | API crashes after reserving quota but before enqueueing/doing work | Reservation `expires_at` passes without commit | `reservations.reap` releases (state `expired`); idempotent retry by client returns existing reservation if still valid | `consumed` unchanged; no leak |
| 2 | Worker crashes mid-delivery (before provider call) | Delivery lease expires; attempt not started | Reclaim, retry | one unit reserved, none committed |
| 3 | Worker crashes **during/after** provider call (`in_flight` attempt) | Lease expiry with `in_flight` attempt | Attempt → `Uncertain`; adapter lookup if available (Postmark search **[U]**); otherwise follow `uncertain` policy (wait for provider events; at `uncertain_timeout` commit reservation and mark `accepted_unconfirmed`, no resend unless `duplicate_tolerant`) | no free sends, no double charge |
| 4 | Provider accepts, commit transaction fails | Attempt row says accepted (written first, same txn as reservation commit or recovered) | Recovery job finds `accepted` attempts with `reserved` reservation → commits | exactly one usage event (key `email:{delivery_id}:accepted`) |
| 5 | Duplicate outbox delivery / consumer retry | `processed` table, unique keys | no-op | single effect |
| 6 | Redis unavailable | Health check | Fall back to PG polling; caches bypassed; alert | state in PG intact |
| 7 | Redis data loss | Streams empty, undispatched outbox rows present | Dispatcher re-drives pending outbox; delivery/steps tables re-claimed by sweepers | no loss |
| 8 | Usage aggregation lag/failure | Aggregator offset/age metric | Replay events (idempotent upserts) | aggregates rebuildable |
| 9 | Counter drift (bug/manual DB change) | Nightly reconciliation | Ledger wins: recompute `consumed`; discrepancy event + alert | enforcement matches ledger |
| 10 | Snapshot stale after missed invalidation | Hourly sweep compares `source_hash` | Recompute | bounded staleness |
| 11 | Workspace creation partially provisioned (warehouse step fails) | `provisioning` older than threshold | Retry idempotent provisioning; alert after N tries | entitlements exist from step 1 |
| 12 | Scheduler leader dies mid-run | Leader lock released | New leader continues; jobs are idempotent | no double invoices/reminders |
| 13 | SePay webhook missed | Poll job | Insert + process | invoice eventually paid |
| 14 | Payment processed but subscription update fails | `invoice.paid` consumer error → retry/DLQ; reconciler finds `paid` invoices with unapplied subscription effect | Re-run consumer (idempotent) | paid ⇒ eventually active |
| 15 | Provider credential becomes invalid | `auth` class failures | Connection → `error`, tenant notified, routing skips/fallback | no endless retries |
| 16 | Backend restart during AI request | Request lost; reservation expires | Released; user retries (new idempotency key or same, returns previous result if completed) | no charge without result |
| 17 | Database failover | Connection errors | Retries; gate returns `temporarily_unavailable` for consuming ops | fail closed |
| 18 | Plan migration crashes midway | Migration `status=running` | Resume batch from cursor; each workspace step idempotent | no partial inconsistency (each workspace atomic) |

## Reservation states

```mermaid
stateDiagram-v2
  [*] --> reserved
  reserved --> committed: commit(actual)
  reserved --> released: definitive failure
  reserved --> expired: TTL w/o heartbeat
  reserved --> uncertain: ambiguous provider result
  uncertain --> committed: evidence of acceptance or timeout policy
  uncertain --> released: evidence of non-acceptance
```

## Repair jobs summary

`reservations.reap`, `email.delivery.recover_in_flight`, `email.reservations.resolve_uncertain`, `usage.reconcile`, `entitlements.sweep_snapshots`, `entitlements.repair_missing_context`, `workspace.provisioning.retry`, `payments.poll_since`, `billing.reapply_paid_invoices`, `messaging.redrive_outbox`. Each exposes metrics (`last_success_at`, `repaired_total`) and alerts when stale ([operations](../../21-devops/deployment-and-operations.md)).

## Runbook stubs (to implement)

Quota counter drift, stuck provisioning, uncertain-email backlog, SePay outage, provider credential mass failure, plan-migration rollback.
