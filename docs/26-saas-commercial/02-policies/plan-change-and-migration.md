# Plan Change and Migration

## Upgrade

1. User selects target plan version (latest published of that plan).
2. System creates a `pending_plan_change(kind=upgrade)` and an invoice for the **prorated difference**: `price_new × remaining_fraction − unused_credit_of_old × remaining_fraction` (all in integer VND; rounding down in the customer's favor) **[R]**. Alternative: start a new period immediately (simpler; no proration) — selectable per plan policy; proration is the default **[R]**.
3. On payment confirmation (idempotent), the subscription switches `plan_version_id`, new allowances are added to buckets (delta), the snapshot is recomputed, `SubscriptionEvent(upgraded)` is written.
4. Until payment, nothing changes. An unpaid upgrade invoice expires after 7 days.

## Downgrade

- Default: **scheduled at period end** (`pending_plan_change(effective_at=period_end)`); entitlements stay until then; user may cancel the pending change.
- Immediate downgrade only by platform admin (with explicit credit decision).
- **Over-limit handling at effective time**: resources above the new limits (e.g. 6 connections when limit is 2, 5 dashboards when limit is 3) are **not deleted**. They become *over-limit*: readable/exportable; mutation of those resources and creation of new ones is blocked for that dimension (`resource_limit_reached`) until the count falls below the limit; owners are notified with a list. Features switched off (e.g. custom SMTP) → the configured provider connection is **disabled, not deleted**; email routing falls back to the platform default (if the category allows) and the tenant is notified; credentials remain encrypted for re-enabling. Scheduled pipelines beyond new schedule limits are paused (not deleted) in least-recently-run order unless the user chooses which first (pre-downgrade checklist UI).
- Buckets: allowance for the new period reflects the new version; consumed history is unaffected.

## Cancel

`cancel_scheduled` → at period end `expired` → Free version limits (same over-limit handling) ([renewal](../03-billing/renewal-and-cancellation.md)).

## Plan version publication vs. existing subscriptions

Pinned by default. Editing a plan = publishing a new version; **existing subscribers keep their pinned version** until an explicit migration ([ADR-036](../../24-decisions/adr/ADR-036-subscription-plan-versioning.md)).

## Migration (platform-initiated)

`plan_migration(id, from_version, to_version, selector, strategy, scheduled_at, notice_days, status, created_by, approved_by)`.

| Strategy | Rule |
|---|---|
| `beneficial_auto` | Target is ≥ source on every dimension and price ≤ source → may apply immediately after approval (e.g. bug-fix versions, new features added) |
| `notice_required` | Any reduction or price increase → customer notice ≥ 30 days (configurable), takes effect at the first renewal after notice; customer may cancel before |
| `opt_in` | Offered in the console; applied on acceptance |
| `contractual` | Enterprise: only by contract amendment |

Dry-run report lists affected workspaces, per-dimension deltas, over-limit resources predicted. Execution is batched, idempotent, audited per workspace (`SubscriptionEvent(migrated)`), and reversible within the notice window. Add-ons and overrides survive migration; conflicts are reported before approval.

## Matrix of who may do what

| Action | Tenant admin | Platform billing_admin | Platform operator |
|---|---|---|---|
| Upgrade/downgrade/cancel own workspace | ✔ (owner role) | – | – |
| Immediate downgrade, credit | – | ✔ (four-eyes over threshold) | – |
| Publish plan version | – | ✔ | – |
| Run migration | – | ✔ (approval by second admin) | – |
