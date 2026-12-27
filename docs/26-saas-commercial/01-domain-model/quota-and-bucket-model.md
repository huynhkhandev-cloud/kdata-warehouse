# Quota and Bucket Model

## Dimension kinds and how each is enforced

| Kind | Meaning | Example | Mechanism |
|---|---|---|---|
| `switch` | Capability on/off | `email.custom_provider:enabled` | Snapshot lookup |
| `limit` (gauge) | Max concurrent *state* (count or size) | `connections.manage:max_connections`, `storage.warehouse:max_bytes` | Count under a per-workspace advisory lock, or last sampled size + reservation |
| `bucket` | Periodic consumable pool | `email.send:monthly_accepted` | Reservation + commit on a bucket row (atomic guarded update) |
| `rate` | Per-window or concurrency cap | `email.send:daily_max`, `pipeline.execute:max_concurrent` | Windowed counter / semaphore row |
| `set` / `config` | Allowed values or parameters | allowed provider types, `max_seconds_per_query` | Snapshot lookup |

A "quota" is any of `limit`, `bucket`, `rate`. **Buckets** are the periodic ones; "do not assume all buckets reset monthly" is met by a per-bucket **reset policy**.

## Bucket definition (per feature dimension, in registry)

| Field | Values |
|---|---|
| `resource_type` | `email_message`, `ai_token`, `ai_request`, `pipeline_run`, `query_second`, `ingested_byte`, … |
| `owner_scope` | `workspace` (default); `user` for per-user buckets (rare); `tenant` for pooled allowances shared by the tenant's workspaces (enterprise option **[R]**) |
| `unit` | Unit of measurement |
| `allowance` | From entitlement (plan + add-ons + overrides) |
| `reset_policy` | `subscription_period`, `calendar_month_utc`, `daily_utc`, `fixed_interval(n days, anchor)`, `never` (lifetime/pack) |
| `expiration` | Allocation-level expiry (add-on packs, grants) |
| `rollover` | `none` (default), `up_to(max)`, `full` (packs) |
| `consumption_rules` | Which operations consume, on which event, in which order of allocations ([accounting](../02-policies/usage-accounting-rules.md)) |

## Tables (conceptual; DDL in [database schema](../07-technical-design/database-schema.md))

- `resource_bucket(id, workspace_id, bucket_key, period_start, period_end, allowance, consumed, reserved, state)` — one row per workspace × bucket × period. `available = allowance − consumed − reserved`.
- `bucket_allocation(id, bucket_id, source_type, source_id, amount, expires_at, priority)` — breakdown of the allowance; `allowance = Σ active allocations`.
- `usage_reservation(id, bucket_id, quantity, state, idempotency_key, expires_at, committed_event_id)`.

Period rows are created lazily at first use or by the scheduler at period start ("roll" job), carrying over allowed rollover amounts as a new allocation (`source_type=rollover`).

## Reserve / commit / release protocol

```mermaid
sequenceDiagram
  participant U as Use case
  participant G as EntitlementGate
  participant DB as PostgreSQL
  U->>G: reserve(email.send:monthly_accepted, 1, idemKey)
  G->>DB: BEGIN
  G->>DB: SELECT reservation by idemKey (return existing if any)
  G->>DB: UPDATE resource_bucket SET reserved=reserved+1 WHERE id=$b AND consumed+reserved+1 <= allowance RETURNING
  alt 0 rows
    G-->>U: DENIED_QUOTA_EXHAUSTED (+ resets_at)
  else 1 row
    G->>DB: INSERT usage_reservation(state=reserved, expires_at)
    G->>DB: COMMIT
    G-->>U: ALLOWED(reservation)
  end
  U->>U: do the work
  U->>G: commit(reservation, actual)
  G->>DB: reserved-=q; consumed+=actual; INSERT usage_event (unique idem) [one txn]
```

Properties:

- **Atomic under concurrency**: the guarded `UPDATE` takes the row lock; a concurrent request blocked on that lock re-evaluates the predicate after the first commits (READ COMMITTED re-check) and fails if no unit remains. With 1 unit left and N parallel requests exactly one succeeds ([concurrency tests](../08-testing/quota-concurrency-tests.md)).
- **Idempotent**: same `idempotency_key` returns the existing reservation/decision; commit of an already `committed` reservation is a no-op returning the existing event.
- **Expiring reservations**: a reaper (scheduler) releases `reserved` rows past `expires_at` unless the owning job heartbeat extends them; released units return to `available`.
- **Overcommit never**: `consumed + reserved ≤ allowance` is also a CHECK constraint (except when `overage_policy = allow_and_bill`, where a separate `overage_consumed` is used).
- **Partial commit**: AI commits actual tokens ≤ reserved; the difference is released. If actual > reserved (estimate too low) the excess is committed best-effort and flagged `over_reserved` (can push `consumed` slightly above allowance only for operations already performed; subsequent reservations are denied).
- **Allowance changes mid-period** (upgrade): allocation inserted, `allowance` recomputed; downgrades never reduce below `consumed + reserved` in the current period.

## Gauge limits

`limit` dimensions are not periodic. To avoid races on "create connection #3 when limit is 2":

1. `pg_advisory_xact_lock(hash(workspace_id, limit_key))`.
2. Count existing rows (with defined counted states) inside the same transaction.
3. `checkLimit(count, +1)`; insert; commit (lock released).

Storage-size gauges are sampled (see [accounting](../02-policies/usage-accounting-rules.md)); enforcement uses `last_sample + in_flight_reservations`.

## Rate dimensions

`daily_max`: a `resource_bucket` with `reset_policy=daily_utc` (same engine). Concurrency (`max_concurrent`): `concurrency_slot` semaphore rows with lease expiry (worker heartbeats), reaped on crash.

## Why PostgreSQL counters plus an event ledger

Counters give O(1) atomic enforcement; the append-only `usage_event` ledger is the source of truth; nightly **reconciliation** recomputes `consumed = Σ events(period)` and alerts/corrects drift ([failure recovery](../07-technical-design/failure-recovery.md)). See [ADR-027](../../24-decisions/adr/ADR-027-quota-and-bucket-accounting-model.md).
