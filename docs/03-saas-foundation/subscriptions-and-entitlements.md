# Subscriptions, Billing and Entitlements

> **Amended.** The commercial unit is now the **workspace**, with versioned plans, a feature registry, buckets and an entitlement resolver. This page remains the conceptual baseline; where it differs, the [SaaS commercial system](../26-saas-commercial/README.md) prevails ([amendments](../26-saas-commercial/01-domain-model/concepts-and-glossary.md#amendments-to-earlier-documents)).

Inspired by Polar's product model. Polar's documentation navigation lists Products, Pricing models, Benefits, Meters, Credits, Subscriptions, Orders, Discounts, Customer Portal and failed-payment handling **[V]** (see [sources](../25-research/sources.md)). Payments are processed through **SePay**, which is bank-transfer based ([sepay](../16-integrations/sepay.md)). The concepts below are separate entities, not one subscription table.

## Entities

```mermaid
erDiagram
  PRODUCT ||--o{ PLAN : offers
  PLAN ||--o{ PRICE : priced_by
  PLAN ||--o{ PLAN_FEATURE : grants
  FEATURE ||--o{ PLAN_FEATURE : in
  BILLING_ACCOUNT ||--o{ SUBSCRIPTION : has
  SUBSCRIPTION ||--o{ SUBSCRIPTION_ITEM : contains
  SUBSCRIPTION ||--o{ INVOICE : bills
  INVOICE ||--o{ PAYMENT_ATTEMPT : paid_by
  PAYMENT_ATTEMPT ||--o| PAYMENT_TRANSACTION : confirmed_by
  SUBSCRIPTION ||--o{ ENTITLEMENT_GRANT : yields
  USAGE_METER ||--o{ USAGE_EVENT : records
  BILLING_ACCOUNT ||--o{ CREDIT_BALANCE : holds
  SUBSCRIPTION ||--o{ SEAT : assigns
  COUPON ||--o{ SUBSCRIPTION : discounts
```

| Entity | Purpose |
|---|---|
| Product | Sellable thing (for example "KData"), with plans |
| Plan | A named bundle of features and limits (Free, Individual, Team, Business, Enterprise) |
| Price | Amount, currency (VND at launch), interval, type: fixed, per-seat, metered, credits |
| Billing Account | The tenant's billing identity; invoice details; the "customer" |
| Subscription | A tenant's plan for a period: state, current period start/end, grace, cancel-at-period-end |
| Subscription Item | One priced line (base, extra seats, add-on) |
| Invoice | Immutable bill with lines, totals, due date, payment code |
| Payment Attempt | Our expectation of a payment (code, amount, expiry) |
| Payment Transaction | A *confirmed* money movement from a verified SePay record (or manual entry by finance) |
| Feature / Entitlement | Capability key with a value type (boolean, integer limit, enum); Plan Feature binds values |
| Entitlement Grant | Materialized per-tenant result: plan features + overrides + add-ons, with source and expiry |
| Usage Meter / Event | Metering ([usage-metering](usage-metering.md)) |
| Credit Balance | Prepaid usage credits (AI tokens, compute minutes) with ledger |
| Seat | Named member consuming a paid seat |
| Coupon / Trial | Discounts; time-boxed plan access |
| Subscription Adjustment | Audited manual change (credit, extension, proration note) |

## Subscription state machine

```mermaid
stateDiagram-v2
  [*] --> trialing: trial
  [*] --> active: free or first payment confirmed
  trialing --> active: payment confirmed
  trialing --> expired: trial ended
  active --> renewal_due: T-7d (reminders)
  renewal_due --> active: payment confirmed
  renewal_due --> past_due: period ended, unpaid
  past_due --> active: payment confirmed (in grace)
  past_due --> suspended: grace elapsed
  suspended --> active: payment confirmed
  suspended --> expired: suspension window elapsed
  active --> canceled_at_period_end: user cancels
  canceled_at_period_end --> expired: period ends
  expired --> [*]
```

## Recurring subscription vs automatic recurring payment

These are different and must not be conflated:

| Concept | Status in this design |
|---|---|
| Recurring subscription **periods** | Yes: monthly or yearly periods with renewal dates |
| **Automatic** recurring collection (card/mandate charge) | **Not supported**. The SePay pages reviewed describe incoming bank-transfer webhooks, QR generation and reconciliation; no mandate or auto-debit feature was found **[V]**. It is not assumed. **[U]** if SePay later documents one, it becomes a new payment method behind the same interface. |
| **Manual renewal** by bank transfer | Yes: the default and only v1 path |
| Invoice generation | Automatic at T-7 days (configurable) |
| Payment reminder | Emails at T-7, T-3, T-0 and during grace |
| Grace period | Default 7 days **[R]** where access continues with a banner |
| Suspension | After grace: read-only for data, pipelines paused, queries blocked beyond a free allowance (policy-defined) |
| Expiration | After a suspension window (default 30 days **[R]**) the tenant drops to Free limits; data over the Free limits is retained read-only for a further window, then eligible for deletion with notice |

## Entitlement engine

- Features are keys such as `connectors.max`, `pipelines.max`, `pipeline.min_interval_minutes`, `warehouse.storage_bytes`, `query.concurrency`, `query.max_seconds`, `dashboards.max`, `members.max`, `ai.tokens.monthly`, `ai.models.allowed`, `retention.bronze_days`, `export.rows_max`.
- `EntitlementService.check(context, key, requested)` reads the cached **Entitlement Grant** set (Redis cache with PostgreSQL as source; invalidated by outbox event on subscription change). It returns `allow`, `deny(limit, current)` or `warn`.
- Checks happen in the application layer of the owning module (creating a connection, starting a run, executing a query, generating with AI). The frontend only *displays* entitlements.
- Limits that depend on consumption (storage, tokens) consult metering aggregates.

## Pricing models evaluated

| Model | Verdict **[R]** |
|---|---|
| Free | Yes (strict limits; personal only) |
| Fixed recurring | Yes (Individual, Team) |
| Seat-based | Yes for organizations (Seat entities) |
| Usage-based | Yes for AI tokens and extra compute through meters; billed in arrears on the next invoice |
| Credit-based | Yes: prepaid credits purchased by transfer; deducted by AI/compute meters |
| Hybrid | Fixed + seats + metered overage |
| Custom enterprise | Manual plan with entitlement overrides and manual invoicing |

## Boundaries

Metering never creates invoices; invoicing reads aggregated, closed-period meter totals ([usage-metering](usage-metering.md)). Entitlements never read invoices; they read grants. Payment confirmation emits an event that the subscription module consumes.
