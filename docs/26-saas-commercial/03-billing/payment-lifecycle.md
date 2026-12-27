# Payment Lifecycle

## Entities (billing module)

| Entity | Purpose / key fields |
|---|---|
| `billing_account` | Invoice identity for a tenant: legal name, address, tax id, contact email |
| `invoice` | `id`, `number` (gapless per year via sequence table), `workspace_id`, `subscription_id`, `billing_account_id`, `status`, `currency`, `total_minor`, `due_at`, `period_start/end`, `kind` (`renewal`, `upgrade`, `addon`, `overage`, `manual`), `payment_code`, `legal_document_ref` |
| `invoice_line` | description, quantity, unit_amount_minor, plan_version_id/addon_version_id, proration flag |
| `payment_attempt` | An expectation: `invoice_id`, `code`, `expected_amount`, `expires_at`, `instruction jsonb` |
| `payment_provider_event` | Raw verified webhook/reconciliation records; `UNIQUE(provider, external_id)` |
| `payment_transaction` | Confirmed money movement linked to an invoice: `amount`, `provider_ref`, `received_at`, `match_type` |
| `credit_note` / `refund_record` | Manual adjustments with approver |

## Invoice states

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> open: issued (QR + code)
  open --> partially_paid: underpayment recorded
  partially_paid --> paid: remainder received
  open --> paid: exact payment
  open --> overdue: due_at passed
  partially_paid --> overdue: due_at passed
  overdue --> paid: payment received
  open --> void: superseded/cancelled
  overdue --> void: admin void
  paid --> [*]
```

## Matching rules (idempotent, deterministic)

Input: a verified `payment_provider_event` with `transferType=in`.

1. Extract candidate codes from `code`, then `content` (normalized: uppercase, strip separators).
2. Find `payment_attempt` by code (exact). None → `unmatched` queue.
3. Compare amount: equal → mark `paid`; less → add to `partially_paid` (sum of transactions); more → `paid` plus `overpayment` credit entry on the billing account (manual resolution, default: credit toward next invoice).
4. Invoice already `paid`/`void` and a further transfer arrives → `duplicate_payment` queue.
5. All state changes happen in one transaction with the event row marked `processed` and outbox events written (`invoice.paid`).

Processing the same provider event twice is a no-op (unique event id + `processed_at` guard).

## After payment

`invoice.paid` consumers (separate idempotent consumers keyed by event id):
- `subscription`: renew/upgrade/activate/reactivate per invoice kind.
- `entitlements`: invalidate snapshot, add allocations (upgrade/add-on).
- `email`: receipt (`payment_received`, protected category).
- `audit`/`metering`: usage attribution.

## Payment history and receipts

Tenant sees invoices (status, amount, dates), downloadable receipt PDF generated from template and stored in the file store (`purpose=invoice`), payment transactions (masked account digits). E-invoice linkage **[U]**.

## "Failed payment" semantics for bank transfer

There is no declined-card event. Failure modes are: unpaid at due date (`overdue`), underpaid, wrong code, overpaid, duplicate. Each has a defined path (above and in [renewal](renewal-and-cancellation.md)); all surface to the customer by email + banner and to operators in the unmatched/partial queues.

## Refunds

Manual only: operator records `refund_record` (amount, reason, approver, bank reference of the outgoing transfer) with four-eyes; the subscription domain applies the consequence (credit note, downgrade/cancel). No automated refund unless SePay documents an API **[U]**.
