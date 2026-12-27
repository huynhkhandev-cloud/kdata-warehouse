# SePay Integration for Subscriptions

Builds on the verified SePay facts in [16-integrations/sepay](../../16-integrations/sepay.md) (webhook payload, ack, retries, HMAC/API-key, QR URL, transactions API). This page defines how the **provider-independent subscription domain** uses SePay ([ADR-035](../../24-decisions/adr/ADR-035-sepay-subscription-lifecycle.md)).

## Capability assessment (what SePay does and does not give us)

| Capability needed | SePay evidence | Design consequence |
|---|---|---|
| Know a payment arrived | Webhook for incoming transfers **[V]** | Primary confirmation channel |
| Recover missed notifications | Transactions list API with `since_id` **[V]** | Scheduled reconciliation |
| Show customer how to pay | VietQR image URL with amount and content **[V]** | Invoice page renders QR + bank details |
| Identify which invoice was paid | `code` / `content` fields **[V]**, matching is ours | Unique payment code per invoice |
| **Automatic recurring card/mandate charge** | **Not found in reviewed docs [V: absent]** | **Not assumed.** Renewal = invoice + reminders + customer-initiated transfer |
| Refunds | **No refund API found** | Manual, recorded, four-eyes |
| Payment status "failed" | Not applicable to bank transfers: only *arrival* is notified | "Failed payment" = invoice unpaid at due date, or under/over-paid |
| Sandbox | Not found **[U]** | Fake SePay server in tests; staging with small real transfers |

Polar's documented concepts (products, prices, meters, subscriptions, orders, benefits, customer portal, failed-payment handling) are used as **design references only** ([sources](../../25-research/sources.md)); Polar is not a dependency, and its automatic-charge model is not available here.

## Provider independence

The subscription/billing domain talks to a `PaymentProvider` port:

```text
port PaymentProvider {
  create_payment_instruction(invoice) -> PaymentInstruction   // QR url, account, amount, code, expires_at
  parse_and_verify_event(raw_request) -> VerifiedPaymentEvent | Rejected
  fetch_transactions(since) -> [ProviderTransaction]          // reconciliation
  capabilities() -> { auto_recurring: false, refunds: false, ... }
}
```

`SePayProvider` implements it. A future provider (card, Stripe-like, Polar-like) could set `auto_recurring: true`; the lifecycle code chooses the renewal strategy from `capabilities()`: `invoice_and_remind` (SePay) vs `auto_charge`. No SePay field names leak into `subscription`/`invoice` tables (stored in `payment_provider_event.raw` and `payment_transaction.provider_ref`).

## Flow overview

```mermaid
flowchart LR
  SUB[Subscription period ending] -->|T-7| INV[Invoice issued]
  INV --> PI[Payment instruction: code + QR]
  PI --> CUST[Customer bank transfer]
  CUST --> SEP[SePay]
  SEP -->|webhook| WH[Webhook endpoint: verify, persist, ack]
  WH --> Q[Outbox/queue]
  Q --> MATCH[Matcher]
  MATCH -->|exact| PAID[Invoice paid]
  PAID --> RENEW[Subscription renewed / upgraded]
  MATCH -->|else| UNM[Unmatched / partial queue in /platform]
  REC[Reconciliation job] --> MATCH
```

Details: [payment lifecycle](payment-lifecycle.md), [renewal](renewal-and-cancellation.md), [reconciliation](payment-reconciliation.md), [webhook security](webhook-security.md).

## Configuration

Per environment: bank account and bank code for QR, SePay API token (reconciliation), webhook auth secret/API key, payment-code prefix. Secrets in the secrets module. One platform bank account for all tenants; **matching by code**, never by sender name.

## Tax and invoicing documents

An *invoice* here is a commercial document/receipt for the customer. Vietnamese e-invoice (hóa đơn điện tử) compliance and VAT rules are **[U]**: need legal/accounting guidance and probably an e-invoice provider integration; the invoice table has `legal_document_ref` for later linkage. No claim of tax compliance is made.
