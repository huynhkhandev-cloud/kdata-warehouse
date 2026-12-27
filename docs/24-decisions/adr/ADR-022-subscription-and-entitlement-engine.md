# ADR-022: Polar-inspired subscription and entitlement engine

| Field | Value |
|---|---|
| ID | ADR-022 |
| Title | Polar-inspired subscription and entitlement engine |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The SaaS needs plans, limits and usage billing. Polar's documented concepts (products, pricing models, benefits, meters, credits, subscriptions, orders, discounts, customer portal, failed payments) [V] are references, not dependencies.

## Decision

Implement an internal engine: products/plans with prices, entitlement templates, meters with idempotent usage events, subscription state machine (active, past_due/grace, suspended, expired, cancelled), invoices and credits. Entitlements are evaluated server-side with a Redis cache invalidated by events; overrides carry expiry and reason.

## Alternatives considered

Use Polar as a merchant of record (not available for SePay/VND bank transfer, unverified); Stripe Billing (not the chosen payment path); hardcoded plan checks (inflexible).

## Advantages

Full control, fits SePay manual-renewal, testable.

## Disadvantages

Billing correctness burden; tax/e-invoice rules **[U]**.

## Impact

- **Operational:** Reconciliation and renewal pipeline monitored.
- **Security:** Server-side enforcement only.
- **Scalability:** Usage events partitioned and aggregated.

## Consequences

Changes to pricing are versioned.

## References

- [subscriptions](../../03-saas-foundation/subscriptions-and-entitlements.md)
- [usage metering](../../03-saas-foundation/usage-metering.md)
- [sources](../../25-research/sources.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
