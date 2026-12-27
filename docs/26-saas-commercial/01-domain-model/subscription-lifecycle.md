# Subscription Lifecycle

Per-workspace subscription (`workspace_subscription`) pinned to a plan version. The commercial state machine below refines the baseline in [subscriptions](../../03-saas-foundation/subscriptions-and-entitlements.md#subscription-state-machine) and is payment-provider independent ([ADR-035](../../24-decisions/adr/ADR-035-sepay-subscription-lifecycle.md)).

## States

| State | Meaning | Entitlement effect |
|---|---|---|
| `active` | Current period valid (Free is permanently `active` with auto-renewing zero-price periods) | Full plan version entitlements |
| `renewal_due` | Within renewal window (default T-7); invoice issued | Same as active |
| `past_due` | Period ended, unpaid, inside **grace** (default 7 days) | Plan entitlements continue; banner; no new add-on purchases |
| `suspended` | Grace elapsed | Paid-only dimensions denied; existing data read-only; Free-baseline dimensions still allowed up to Free limits **[R]** |
| `cancel_scheduled` | User cancelled; ends at period end | Same as active until `ends_at` |
| `expired` | Suspension window elapsed or cancellation took effect | Resolves against the current Free plan version; over-limit resources become read-only |
| `trialing` | Optional trial | Plan entitlements until trial end |

```mermaid
stateDiagram-v2
  [*] --> active: workspace created (Free) / paid activation
  active --> renewal_due: T-7
  renewal_due --> active: payment confirmed (new period)
  renewal_due --> past_due: period end, unpaid
  past_due --> active: payment confirmed
  past_due --> suspended: grace over
  suspended --> active: payment confirmed (reactivation)
  suspended --> expired: suspension window over
  active --> cancel_scheduled: cancel
  cancel_scheduled --> active: undo cancel
  cancel_scheduled --> expired: period end
  expired --> active: new paid subscription
```

Transitions are performed by the `subscription` use cases only, are idempotent (state + `expected_from` guard), emit `SubscriptionEvent` rows and outbox events, and trigger entitlement snapshot invalidation.

## Entities

- `workspace_subscription(id, workspace_id, plan_version_id, state, period_start, period_end, grace_ends_at, suspended_at, cancel_at_period_end, pending_change_id, billing_account_id, created_at)`; partial unique index: **one non-terminal subscription per workspace**.
- `subscription_event(id, subscription_id, type, from_state, to_state, actor, reason, payload, occurred_at)` — append-only audit.
- `pending_plan_change(id, subscription_id, target_plan_version_id, effective_at, kind: upgrade|downgrade|migration, status)`.

## Operations

| Operation | Rule (details: [plan change](../02-policies/plan-change-and-migration.md), [renewal](../03-billing/renewal-and-cancellation.md)) |
|---|---|
| Create | Free automatically at workspace creation; paid by upgrade |
| Upgrade | Takes effect when the prorated invoice is paid; entitlements raised immediately after confirmation |
| Downgrade | Scheduled for period end (default); immediate only by platform admin with credit |
| Cancel | Marks `cancel_scheduled`; never deletes data |
| Reactivate | Pay outstanding invoice or buy a new period; `suspended → active` |
| Renew | Invoice at T-7, reminders T-3/T-1/T-0, grace on `past_due` |

## Clocks

All transitions are driven by the `scheduler` role evaluating `period_end`, `grace_ends_at` etc. in UTC; evaluation is idempotent and tolerant of missed ticks (catch-up on next tick). Time-based transitions never depend on Redis.
