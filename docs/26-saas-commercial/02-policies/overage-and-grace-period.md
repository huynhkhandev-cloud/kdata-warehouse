# Overage and Grace Period

Two different mechanisms: **overage** concerns usage beyond an allowance within an active subscription; **grace** concerns payment lateness.

## Overage policies (per quota dimension, in `quota_policy`)

| Policy | Behavior | Default for |
|---|---|---|
| `deny` | Hard stop at 100% | All dimensions initially |
| `soft_limit` | Allow up to `soft_limit_pct` (e.g. 110%) with warning to absorb race/estimate errors, then deny | AI tokens estimation slack **[R]** |
| `allow_and_bill` | Continue consuming; excess units recorded as overage, priced per unit, billed on the next invoice, with a **hard cap** (`overage_cap`) | Enterprise/Business, opt-in only |

Because SePay has no automatic charging ([sepay](../03-billing/sepay-integration.md)), `allow_and_bill` creates receivables that depend on customer payment; therefore it is limited to plans with invoicing relationship and capped, and unpaid overage invoices are handled by the same grace/suspension lifecycle. Pay-as-you-go credit packs (prepaid add-ons) are the preferred model **[R]**.

## Grace period (payment)

| Parameter | Default **[R]** | Configurable per |
|---|---|---|
| Renewal invoice lead | 7 days before period end | Plan version |
| Reminders | T-7, T-3, T-1, T-0 | Plan version |
| Grace after period end | 7 days (`past_due`) | Plan version |
| Suspension window | 30 days after grace | Plan version |
| Data retention after expiry | Read-only retention 90 days beyond Free limits, then deletion with 30-day notice | Platform policy |

During **grace**: full entitlements, banner and emails, no new add-ons. During **suspension**: paid-only dimensions denied (`subscription_inactive`), pipelines paused (state `Skipped: subscription_inactive`), SQL/dashboards read-only up to Free-plan limits, email limited to protected categories plus Free-baseline allowance, data safe. Reactivation on payment restores everything immediately and does not lose queued configuration.

Enterprise contracts may define custom grace windows (stored in contract terms).

## Interactions

- Quota exhaustion never triggers suspension.
- Suspension of a subscription does not delete buckets; periods keep rolling at Free values while suspended/expired.
- Overage invoices appear as lines on the next renewal invoice or a standalone invoice if the subscription is cancelling.
