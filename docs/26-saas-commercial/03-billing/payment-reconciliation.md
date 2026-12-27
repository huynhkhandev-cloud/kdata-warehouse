# Payment Reconciliation

Goal: no payment lost, none applied twice, every discrepancy visible.

## Sources

1. **Webhook events** (primary, near real-time).
2. **SePay transactions API** `GET /v2/transactions` (Bearer token, `per_page ≤ 100`, `since_id`) **[V]** for catch-up.
3. **Internal ledger**: `payment_provider_event`, `payment_transaction`, invoices.
4. **Bank statement export** (manual monthly check by finance, outside the system; import tool is **[U]**).

## Jobs

| Job | Schedule | Behavior |
|---|---|---|
| `payments.poll_since` | every 15 min | Fetch transactions with `id > last_seen_id` (stored cursor); for each, insert `payment_provider_event(source=reconciliation)` with `ON CONFLICT (provider, external_id) DO NOTHING`; new rows are processed by the matcher exactly like webhook events |
| `payments.daily_sweep` | daily | Re-fetch the last 3 days regardless of cursor; compare each provider transaction with local events: missing → insert; present but different amount/direction/date → `reconciliation_discrepancy` (alert) |
| `payments.stale_attempts` | hourly | Expire `payment_attempt` past expiry; void unpaid upgrade invoices |
| `payments.unmatched_digest` | daily | Email summary to billing admins of unmatched/partial/duplicate items older than 24 h |

Webhook retry window (~33 min, 8 sends **[V]**) is far shorter than the longest outage we must survive; polling closes that gap.

## Discrepancy classes

| Class | Handling |
|---|---|
| Webhook never arrived | Found by poll; processed normally; metric `webhook_missed_total` |
| Duplicate webhook | Unique event id → no-op |
| Amount mismatch (webhook vs API) | Trust API record, flag, hold auto-activation, manual review |
| Unknown code | Unmatched queue; support contacts customer using the bank content line |
| Under/over/duplicate payment | Queues described in [payment lifecycle](payment-lifecycle.md) |
| Outgoing transfer (`out`) | Recorded, never matched to invoices; relevant for refunds record |

## Operator UI

`/platform → Billing → Reconciliation`: runs history, discrepancy list, unmatched transfers with "assign to invoice" (four-eyes above a threshold), export CSV ([billing console](../05-platform-administration/usage-management-console.md) covers usage; payments live in the plan console section "Payments").

## Auditability

Every manual assignment/void/adjustment writes `platform_audit` and `subscription_event`; amounts stored as integers; the ledger is append-only (corrections via credit/debit notes).

## Tests

See [billing reconciliation tests](../08-testing/billing-reconciliation-tests.md).
