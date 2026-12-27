# SePay Integration (Payments)

> Subscription lifecycle, per-workspace invoices, plan changes and reconciliation design: [SePay for subscriptions](../26-saas-commercial/03-billing/sepay-integration.md).

SePay is a Vietnamese bank-transfer notification service. The model is **customer pays by bank transfer (VietQR); SePay notifies us by webhook; we match, activate and reconcile** ([ADR-023](../24-decisions/adr/ADR-023-sepay-payment-model.md)). Facts below were read from SePay's developer documentation in this session **[V]**; re-verify before implementation because docs change.

## Verified capabilities and limits

| Topic | Fact |
|---|---|
| Webhook | HTTP POST JSON with `id` (unique transaction id), `gateway`, `transactionDate`, `accountNumber`, `subAccount`, `code` (payment code, nullable), `content`, `transferType` (`in`/`out`), `transferAmount`, `accumulated`, `referenceCode` |
| Acknowledge | Respond HTTP 200/201 with body exactly `{"success": true}` within 30 s, otherwise SePay retries |
| Retries | Up to 8 sends total over ~33 minutes (Fibonacci schedule) |
| Auth options | none, API Key (`Authorization: Apikey <key>`), or HMAC-SHA256 (`X-SePay-Signature: sha256=<hex>` computed over `{timestamp}.{raw_body}` with `X-SePay-Timestamp`) |
| Recommendations by SePay | Reject timestamps older than 5 minutes, allow-list SePay IPs, dedupe by transaction `id` |
| QR | `https://vietqr.app/img?acc=<account>&bank=<bank>&amount=<n>&des=<content>` renders a VietQR image |
| Reconciliation API | `GET https://userapi.sepay.vn/v2/transactions` with Bearer token, `per_page` ≤ 100, `since_id` |
| **Not found** | Refund API; automatic recurring card/auto-debit. **Do not assume them.** [U] |

## Payment model

Subscriptions are **manual-renewal**: each period an invoice is issued and the customer pays by transfer. No card-on-file or auto-charge is promised ([subscriptions](../03-saas-foundation/subscriptions-and-entitlements.md)).

```mermaid
sequenceDiagram
  participant C as Customer
  participant APP as KData
  participant B as Bank
  participant S as SePay
  APP->>C: Invoice + QR (amount, unique payment code)
  C->>B: Transfer with payment code in content
  B->>S: Credit notification
  S->>APP: POST /v1/webhooks/sepay
  APP->>APP: verify, persist raw event, dedupe on id, respond {"success":true}
  APP-->>APP: async: match -> mark paid -> activate/extend -> email receipt
  APP->>S: periodic reconciliation (GET transactions since_id)
```

## Payment code and matching

- Each invoice gets a **unique, short, bank-safe payment code** (e.g. `KD` + base32 of invoice sequence + check char) placed in QR `des`. Banks may strip/alter characters, so the matcher normalizes (uppercase, remove separators) and searches `code` first, then `content`.
- Match outcomes: `exact` (code found, amount equals), `underpaid`, `overpaid`, `unknown_code`, `duplicate`, `wrong_direction` (`out`). Only `exact` auto-activates. Underpaid stays open (customer can pay the remainder using the same code; partial payments are summed); overpaid activates and records a credit/over-payment for manual resolution; unknown goes to the **unmatched queue** in `/platform` ([admin inventory](../15-platform-administration/admin-feature-inventory.md)).
- Amounts are integers in VND (no decimals); currency fixed per invoice.

## Webhook handler requirements

1. Read the **raw body** (needed for HMAC), verify HMAC or API key with constant-time comparison; check timestamp window ±5 min; optional IP allow-list at the proxy. HMAC verification depends on crypto availability (G4, spike S3).
2. Persist `payment.provider_event(provider='sepay', external_id=id, raw jsonb, received_at, status)` with `UNIQUE(provider, external_id)`; on conflict return `{"success": true}` (idempotent).
3. Enqueue processing via outbox/queue (critical queue); respond within a second; never do matching inline.
4. Processing is idempotent and transactional: create `payment.transaction`, link to invoice, update invoice status, emit `invoice.paid` (outbox) in one transaction.
5. Errors in processing do not change the HTTP response (already acknowledged); they surface as dead letters with alerts.

## Reconciliation

Scheduled job (e.g. every 15 min and a daily full sweep) pulls transactions by `since_id` and compares with stored provider events; missing ones are inserted as `source=reconciliation` and processed; mismatches (amount/direction) raise admin alerts. Token stored in secrets. This covers webhook delivery gaps beyond SePay's ~33-minute retry window.

## Refunds and recurring

Refunds: **manual out-of-band bank transfer** recorded in the platform as a refund entry with approver (four-eyes); no automated refund is built unless SePay documents an API **[U]**. Recurring: renewal reminders and invoices only; any automatic debit capability is **[U]** and out of MVP.

## Security and compliance

No card data is handled (PCI scope minimal); store only transfer metadata; webhook secrets rotated via secrets module with dual-secret overlap; log redaction of account numbers beyond last 4; invoices include required Vietnamese e-invoice obligations — legal requirement **[U]**, needs counsel and an e-invoice provider integration decision.

## Test strategy

Signed-fixture contract tests (valid/invalid HMAC, stale timestamp, duplicate id, wrong direction, underpay/overpay), replay of the 8-retry schedule, reconciliation gap simulation ([testing](../20-testing/testing-strategy.md)). A sandbox/test mode from SePay is **[U]**.
