# Quota Reset and Rollover

## Reset policies

| Policy | Period boundaries | Typical use |
|---|---|---|
| `subscription_period` (default) | Aligned to the subscription's current period (`period_start`..`period_end`); Free uses monthly anniversary of creation | Emails, AI, pipeline runs |
| `calendar_month_utc` | 1st 00:00 UTC to next 1st | Optional for plans wanting simple calendar semantics |
| `daily_utc` | 00:00–24:00 UTC | `email.send:daily_max` |
| `fixed_interval(n, anchor)` | Every n days from anchor | Weekly allowances |
| `never` | No reset; allocation expires by `expires_at` | One-time packs |

Half-open `[start, end)`, UTC; the workspace time zone is display-only.

## Rolling the period

Scheduler job `buckets.roll`:

1. Selects buckets whose `period_end <= now()` (batch, `SKIP LOCKED`).
2. Closes the old row (`state=closed`, final `consumed` frozen after a short settlement delay for late events, default 1 h) and creates the next period row with allowance recomputed from the **current snapshot**.
3. Applies rollover (below).
4. Re-arms threshold notifications (new row has `warn_level = 0`).
5. Releases/reconciles stale reservations from the closed period (committed late events are charged to the period of `occurred_at` if still open, otherwise to the current period with `late=true`).

Lazy creation: if a consuming call finds no row for the current period, the gate creates it (guarded by unique `(workspace, bucket_key, period_start)`).

## Mid-period changes

| Change | Effect |
|---|---|
| Upgrade | Additional allowance allocation = new plan allowance − old (not reset to full; period dates preserved unless the billing period itself restarts on upgrade payment, then buckets re-anchor with prorated allowance **[R]**) |
| Downgrade | Effective at period end; current allowance unchanged |
| Add-on purchase | New allocation (recurring: period-aligned; pack: own expiry) |
| Override/grant | Allocation with its own expiry |
| Subscription anniversary change (e.g. reactivation) | New period starts at reactivation; unused allowance of the lapsed period is not restored |

## Rollover

Default **none**: unused allowance expires at period end. Per-dimension `rollover` may be `up_to(max_units)` (carry forward into a `rollover` allocation that expires at the end of the *next* period) or `full` (packs). Rollover is configured in the quota policy and shown in the tenant usage page. Rolled-over units are **consumed last-in-first-out by expiry** (earliest-expiring first), after the base allowance.

## Consumption order across allocations

1. Allocations expiring soonest first (rollover before base before packs with later expiry); among equal expiry: plan, grant, add-on, override.
2. Overage (if policy permits) only after all allocations are exhausted.

The bucket row's `allowance` is the sum of active allocations; per-allocation consumption is tracked via `bucket_allocation.consumed` so expiries are exact.

## Display

Tenant usage page shows: allowance, used, reserved, available, **next reset date**, rollover amounts and expiring packs ([usage dashboard](../06-tenant-experience/usage-and-quota-dashboard.md)).
