# ADR-035: SePay subscription lifecycle (manual renewal)

| Field | Value |
|---|---|
| ID | ADR-035 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

SePay documents incoming-transfer webhooks, QR and a transactions API; no automatic recurring charge or refund API was found.

## Problem

Offer recurring subscriptions without assuming auto-debit, keeping the domain provider-independent.

## Options considered

(1) Assume recurring auto-charge (unsupported). (2) Pay-as-you-go prepaid only. (3) Recurring periods with invoice + reminders + customer-initiated transfer, grace, suspension, expiry, behind a `PaymentProvider` port with capability flags.

## Decision

Option 3 as described in [SePay integration](../../26-saas-commercial/03-billing/sepay-integration.md): invoices with unique payment codes, webhook + polling reconciliation, partial/over/duplicate queues, manual refunds, state machine independent of provider.

## Trade-offs

Customer friction each renewal; operational queues for mismatches; no tax-compliance claim.

## Security implications

HMAC/API-key verification, replay window, IP allow-list, four-eyes for manual payment assignment.

## Operational implications

Reconciliation jobs, unmatched digest, alerts.

## Migration implications

Adds workspace-level subscription to billing; tenant-level `billing_account` retained for invoice identity.

## References

- [payment lifecycle](../../26-saas-commercial/03-billing/payment-lifecycle.md)
- [ADR-023](ADR-023-sepay-payment-model.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
