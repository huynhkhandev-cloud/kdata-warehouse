# ADR-023: SePay bank-transfer payments with manual renewals and reconciliation

| Field | Value |
|---|---|
| ID | ADR-023 |
| Title | SePay bank-transfer payments with manual renewals and reconciliation |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

SePay provides webhook notifications of incoming transfers and a transactions API; no refund or recurring auto-debit API was found [V].

## Decision

Issue invoices with unique payment codes and VietQR; accept webhooks with HMAC/API-key verification and idempotent persistence; match, activate, and reconcile via API; handle under/overpayments in an admin queue; refunds are manual. Recurring collection is not promised.

## Alternatives considered

Card gateway with tokenization (not requested); manual spreadsheet reconciliation (error-prone).

## Advantages

Fits Vietnamese bank-transfer market; no card data in scope.

## Disadvantages

Customer friction each renewal; matching edge cases.

## Impact

- **Operational:** Unmatched queue and reconciliation reports.
- **Security:** Signature verification, replay window, IP allow-list.
- **Scalability:** Webhook processing async.

## Consequences

Payment features depend on crypto availability (S3).

## References

- [SePay](../../16-integrations/sepay.md)
- [sources](../../25-research/sources.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
