# SaaS Commercial and Entitlement System

Platform-wide foundation for plans, features, entitlements, quotas, usage metering, subscriptions and the tenant-managed email module. It **extends** [subscriptions and entitlements](../03-saas-foundation/subscriptions-and-entitlements.md) and [usage metering](../03-saas-foundation/usage-metering.md) (which remain the conceptual baseline) and **supersedes them where noted** in [concepts](01-domain-model/concepts-and-glossary.md#amendments-to-earlier-documents).

> Placement: the brief suggested `08-saas-commercial`, but `08` is already `08-metadata-and-governance`. This section is numbered `26` to avoid renumbering and breaking existing links. Evidence tags: **[V]** verified, **[R]** recommendation, **[A]** assumption, **[U]** unresolved.

## Design in one paragraph

The **workspace** is the commercial unit. Modules never hardcode limits: they declare **features** (stable keys with dimensions) in a registry and call one gate, `EntitlementGate`, which resolves the workspace's effective entitlements (pinned plan version + add-ons + contract terms + overrides), checks boolean features, count limits, rates and **periodic buckets**, and returns an explicit **decision**. Consumption is recorded as immutable **usage events**; buckets are guarded counters updated atomically with reservations and reconciled against the event ledger. Exhausting one bucket denies only operations that need that bucket. Email is the first full consumer: per-workspace providers (Cloudflare, Postmark, custom SMTP, generic HTTP), AI-assisted templates, routing with idempotent fallback, all running in the shared backend worker.

```mermaid
flowchart LR
  M[Any module] -->|declare| FR[Feature registry]
  M -->|check / reserve| G[EntitlementGate]
  G --> ER[Entitlement resolver + snapshot cache]
  G --> BK[Bucket + reservation engine]
  BK --> UE[(Usage event ledger)]
  UE --> AG[Aggregation + reconciliation]
  PLN[Plans / versions / add-ons / overrides] --> ER
  SUB[Subscription lifecycle] --> ER
  PAY[SePay payments] --> SUB
  AG --> UI[Tenant + platform consoles]
```

## Index

| Area | Documents |
|---|---|
| 01 Domain model | [concepts](01-domain-model/concepts-and-glossary.md), [plans](01-domain-model/plans-and-plan-versions.md), [feature registry](01-domain-model/feature-registry.md), [entitlements](01-domain-model/entitlements.md), [quota and buckets](01-domain-model/quota-and-bucket-model.md), [usage metering](01-domain-model/usage-metering.md), [subscription lifecycle](01-domain-model/subscription-lifecycle.md), [add-ons and overrides](01-domain-model/addons-and-enterprise-overrides.md) |
| 02 Policies | [Free plan](02-policies/free-plan-policy.md), [ownership limits](02-policies/workspace-ownership-limits.md), [enforcement](02-policies/quota-enforcement-policy.md), [reset and rollover](02-policies/quota-reset-and-rollover.md), [overage and grace](02-policies/overage-and-grace-period.md), [accounting rules](02-policies/usage-accounting-rules.md), [plan change and migration](02-policies/plan-change-and-migration.md) |
| 03 Billing | [SePay integration](03-billing/sepay-integration.md), [payment lifecycle](03-billing/payment-lifecycle.md), [renewal and cancellation](03-billing/renewal-and-cancellation.md), [reconciliation](03-billing/payment-reconciliation.md), [webhook security](03-billing/webhook-security.md) |
| 04 Email | [architecture](04-email-management/email-architecture.md), [provider abstraction](04-email-management/provider-abstraction.md), [tenant configuration](04-email-management/tenant-provider-configuration.md), [Cloudflare](04-email-management/cloudflare-integration.md), [Postmark](04-email-management/postmark-integration.md), [SMTP](04-email-management/custom-smtp-integration.md), [routing and fallback](04-email-management/email-routing-and-fallback.md), [delivery lifecycle](04-email-management/email-delivery-lifecycle.md), [templates](04-email-management/email-template-management.md), [AI templates](04-email-management/ai-template-generation.md), [security and observability](04-email-management/email-security-and-observability.md) |
| 05 Platform admin | [plans](05-platform-administration/plan-management-console.md), [features](05-platform-administration/feature-management-console.md), [quotas](05-platform-administration/quota-management-console.md), [usage](05-platform-administration/usage-management-console.md), [overrides](05-platform-administration/entitlement-override-management.md) |
| 06 Tenant experience | [subscription UI](06-tenant-experience/subscription-workspace-ui.md), [email settings](06-tenant-experience/email-settings-ui.md), [template editor](06-tenant-experience/email-template-editor.md), [usage dashboard](06-tenant-experience/usage-and-quota-dashboard.md) |
| 07 Technical design | [database schema](07-technical-design/database-schema.md), [API contracts](07-technical-design/api-contracts.md), [background processing](07-technical-design/background-processing.md), [event catalog](07-technical-design/event-catalog.md), [security model](07-technical-design/security-model.md), [failure recovery](07-technical-design/failure-recovery.md) |
| 08 Testing | [entitlement tests](08-testing/entitlement-test-strategy.md), [quota concurrency](08-testing/quota-concurrency-tests.md), [tenant isolation](08-testing/tenant-isolation-tests.md), [provider contract tests](08-testing/email-provider-contract-tests.md), [billing reconciliation](08-testing/billing-reconciliation-tests.md) |
| Decisions | ADR-026 … ADR-037 in the [ADR index](../24-decisions/README.md) |
| Roadmap and acceptance | [commercial roadmap](../23-roadmap/implementation-roadmap.md#commercial-and-email-program) and [acceptance traceability](08-testing/entitlement-test-strategy.md#acceptance-criteria-traceability) |

## Unresolved summary

Final plan matrix and prices (product decision). SMTP client and STARTTLS feasibility in Blood. HTML sanitizer implementation. Cloudflare delivery events. SePay refund/recurring. E-invoice law. See each document's **[U]** tags and [blood-feasibility](../13-backend/blood-feasibility.md).
