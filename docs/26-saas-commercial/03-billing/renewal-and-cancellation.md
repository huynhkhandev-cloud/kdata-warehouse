# Renewal and Cancellation

## Renewal pipeline (scheduler jobs, idempotent)

| When | Job | Action |
|---|---|---|
| T-7 d (plan setting) | `billing.issue_renewal_invoices` | For each paid `active` subscription not cancelling and without an open renewal invoice: create invoice (`kind=renewal`, idempotent by `(subscription, period_end)`), payment attempt + QR, state → `renewal_due`, email `renewal_invoice` |
| T-3, T-1, T-0 | `billing.send_reminders` | Email + in-app banner if invoice unpaid; each reminder recorded in `billing_notification(invoice, kind)` unique, so reruns never duplicate |
| Payment confirmed (any time before or in grace) | consumer of `invoice.paid` | New period `[old_end, old_end + period)` (early payment extends from old end, not from payment date); buckets roll at old end; state `active` |
| `period_end` reached, unpaid | `subscription.advance_states` | `past_due`; `grace_ends_at = period_end + grace`; email `payment_overdue` |
| `grace_ends_at` reached | same | `suspended`; email `subscription_suspended`; entitlement snapshot restricts |
| Suspension window elapsed | same | `expired` → Free version; email `subscription_expired` |

Late payment inside grace continues the **original period chain** (no gap pricing); after suspension, reactivation by paying the outstanding invoice starts a new period from the payment date **[R]**.

## No automatic charging

Customers must act every period. To limit churn from forgetfulness: multi-month/annual prepay discounts (plan prices), reminder cadence, in-app "Pay now" banner with a persistent QR, and payment-code reuse (the same invoice code stays valid until expiry/void).

## Cancellation

- `cancel_at_period_end = true` (state `cancel_scheduled`); open renewal invoice is voided; reminders stop.
- Effective at `period_end`: `expired` → Free; **no data deletion**; over-limit resources become read-only ([plan change](../02-policies/plan-change-and-migration.md)).
- Customer may revert before `period_end`.
- Immediate cancellation with refund is a manual support process.
- Data retention after expiry: see [grace](../02-policies/overage-and-grace-period.md); deletion warnings by email.

## Reactivation

Pay an open/overdue invoice or select a plan: payment confirmation transitions `suspended`/`expired` → `active`, snapshots recomputed, paused pipelines resumable (a banner offers "resume paused schedules"; they do not auto-run a backlog of missed runs — only the next scheduled run).

## Plan change at renewal

If a downgrade is pending, the renewal invoice is generated against the **target** plan version price.

## Price changes

Existing subscribers keep their pinned version's price until migration with notice ([plan-change](../02-policies/plan-change-and-migration.md)).

## Operator controls

Extend grace, comp a period, void invoices, move to a different plan — all audited with reason ([platform plan console](../05-platform-administration/plan-management-console.md)).
