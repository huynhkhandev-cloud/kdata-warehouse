# Concepts and Glossary

The brief insists these are **separate concepts**, not one generic `limit` field. This page fixes the vocabulary used everywhere.

## Scopes of limits

| Scope | Examples | Owner / source | Where enforced |
|---|---|---|---|
| **Platform** | Global request rate, max upload size, max AI output tokens, abuse caps | Platform config (`platform_setting`) | Gateways, HTTP middleware; cannot be raised by plan |
| **User** | Max owned workspaces (default 3), sessions, API tokens | Platform setting + per-user override | Identity/tenancy use cases ([ownership](../02-policies/workspace-ownership-limits.md)) |
| **Workspace** | Members, connections count, dashboards count | Entitlements of the workspace | `EntitlementGate` |
| **Feature entitlement** | Custom SMTP allowed, AI templates allowed | Plan version + add-ons + overrides | `EntitlementGate` |
| **Resource quota** | Monthly accepted emails, AI tokens, pipeline runs | Buckets | Bucket engine |
| **Usage-based billing** | Overage billed per unit | Price + meter | Invoicing at period close |
| **Subscription restriction** | Suspended: paid features denied, read-only | Subscription state | Gate (state check first) |

## Glossary

| Term | Definition |
|---|---|
| **Feature** | A capability with a stable key (e.g. `email.send`), category, description, version and a declared set of **dimensions**. Declared by the owning module in code, synchronized to DB ([registry](feature-registry.md)). |
| **Dimension** | One measurable or switchable aspect of a feature, addressed as `feature:dimension` (e.g. `email.send:monthly_accepted`). Each has a **kind**: `switch`, `limit` (gauge/count), `bucket` (periodic counter), `rate` (per interval/concurrency), `set` (allowed values), `config`. |
| **Plan** | Commercial offering (Free, Starter, …). A named container; has no values itself. |
| **Plan version** | Immutable published snapshot of prices, billing periods and dimension values. Subscriptions pin a version. |
| **Entitlement** | The *effective* value of one dimension for one workspace after resolution. |
| **Entitlement snapshot** | Materialized, versioned document of all effective entitlements for a workspace. |
| **Quota** | A measurable limit on a `limit`, `bucket` or `rate` dimension, with a **quota policy** (thresholds, overage, reset, async behavior). |
| **Bucket** | Per-workspace, per-period pool backing a `bucket` dimension: allowance, reserved, consumed, reset policy ([model](quota-and-bucket-model.md)). |
| **Bucket allocation** | A grant of allowance to a bucket from a source (plan, add-on, override, grant), with expiry. |
| **Reservation** | A temporary hold on bucket units during an in-flight operation. |
| **Usage event** | Immutable fact of consumption or state sampling ([metering](usage-metering.md)). |
| **Usage aggregate** | Derived totals per period/dimension, rebuildable from events. |
| **Subscription** | Workspace ↔ plan-version relationship with lifecycle state and effective dates. |
| **Add-on** | Separately purchasable entitlement/allowance; additive. |
| **Override** | Audited platform-admin exception to the resolved entitlement, with reason and expiry. |
| **Decision** | Result of a gate call: one of the seven outcomes in [enforcement](../02-policies/quota-enforcement-policy.md). |
| **Commercial unit** | The workspace: it has a subscription, entitlements and buckets. |

## Amendments to earlier documents

| Earlier statement | Amendment |
|---|---|
| Subscription attaches to the **tenant**; v1 creates one workspace per tenant ([multi-tenancy](../../03-saas-foundation/multi-tenancy-and-workspaces.md)) | **The workspace is the commercial unit.** Each workspace has its own subscription, entitlements, buckets and email configuration. The tenant remains the isolation/identity boundary and holds the *billing account* (invoice identity) that workspaces owned by it may share. A user may own up to 3 workspaces. The "exactly one personal tenant" rule stays; additional workspaces belong to the owner's tenant unless created inside an organization tenant. **[R]**, to be ratified in [ADR-030](../../24-decisions/adr/ADR-030-workspace-ownership-limit-enforcement.md). |
| Plan names Individual/Team/Business | Illustrative only. The plan catalogue is data; the brief's examples (Free, Starter, Professional, Business, Enterprise) are used in examples. |
| `ai.tokens.monthly`, `connectors.max` style keys | Replaced by `feature:dimension` keys; mapping table in [feature registry](feature-registry.md#legacy-key-mapping). |
| Metering aligns to subscription period | Retained as the default reset anchor; other reset policies allowed per bucket ([reset](../02-policies/quota-reset-and-rollover.md)). |
| Redis counters advisory | Retained and strengthened: PostgreSQL buckets are the enforcement authority, Redis only caches snapshots. |
