# Platform Admin Feature Inventory

Every customer-facing capability must be operable, observable and supportable from `/platform`. This inventory is the contract; the coverage map at the end links each customer feature to its owning module, admin surface, permission and monitoring.

## Inventory by domain

| # | Domain | Admin capabilities |
|---|---|---|
| 1 | Tenant management | list/search, create, view, suspend/reactivate (with reason, notifications), soft delete + retention hold, export, notes, plan/limits overview, region/warehouse placement, tenancy tier change (schema → dedicated DB) |
| 2 | Workspace management | list per tenant, state, warehouse role/schema health, provisioning retries, quota overrides |
| 3 | User management | search, view identities and linked providers, lock/unlock, force sign-out, resend verification/reset, merge/unlink under policy, GDPR export/delete workflow |
| 4 | Plans & pricing | CRUD plans/prices (versioned, effective dates), meters, entitlement templates, grandfathering rules, discount codes |
| 5 | Subscriptions | view lifecycle state, manual state transitions (guarded), extend grace, comp periods, cancellations, renewals pipeline (T-7 invoices), plan change simulations |
| 6 | Entitlements | effective entitlements per workspace, overrides with expiry and reason, cache invalidation |
| 7 | Billing & payments | invoices, SePay transactions, matching status, unmatched/duplicate transfer queue with assign-to-invoice, manual mark paid (four-eyes), refunds recorded as manual process (no refund API verified), reconciliation job runs and diffs |
| 8 | Usage & metering | meters per tenant, event ingestion lag, anomaly flags, recompute/backfill, export for invoicing |
| 9 | Orchestration | all runs across tenants (filters), run/step details, cancel/retry (guarded), stuck/NeedsAttention queue, schedules, concurrency and fairness settings |
| 10 | Queues & workers | queue depth/age, consumers, leader status, dead letters (inspect/replay/discard), outbox backlog, redrive tools |
| 11 | Warehouse operations | warehouse inventory, capacity (size, schema count, connections), long-running queries (view/cancel), role/privilege audit, schema drift reports, migrations status |
| 12 | Connectors | connector registry versions, enable/disable per plan, failure statistics, certification status |
| 13 | Semantic/BI oversight | counts and health only (no content): failing dashboards rate, slow metrics, certified metrics counts |
| 14 | AI | provider config, per-tenant enablement, usage and cost, error rates, evaluation results, kill-switch |
| 15 | Email | Cloudflare delivery log, bounces, suppression list, template versions and previews, resend, rate limits, domain/sender configuration status |
| 16 | Integrations health | Redis, PostgreSQL (operational/warehouse), SePay webhook status and last events, Cloudflare API status, OIDC providers (KAuth/Google) health |
| 17 | File storage | quota usage, orphan scan results, purge tools, virus-scan status if enabled |
| 18 | Security | audit log search, staff sessions, failed-login/anomaly view, IP blocks, API token overview (hashes never), SSO configs per tenant |
| 19 | Feature flags & config | flags by tenant/plan/percentage, kill switches, maintenance mode, announcement banners |
| 20 | Support | tenant lookup, timeline view (key events), impersonation request, diagnostics bundle (metadata only) |
| 21 | Analytics for operator | MRR, churn, activation funnels, usage vs plan, cost per tenant (aggregate) |
| 22 | Compliance | data retention policies, deletion requests, access reviews, evidence exports |
| 23 | Release & system | version/build info, migrations, scheduled maintenance, job runner for one-off admin tasks (allow-listed, audited) |

All write actions: permission-checked, reason-required where destructive, audited ([roles](platform-roles-and-access.md)).

## Customer feature → module → admin → permission → monitoring coverage map

| Customer feature | Owning module | Admin surface | Permission | Monitoring / signal |
|---|---|---|---|---|
| Sign-in, OIDC, linking | identity | Users, Security | `platform:user:read/lock` | login failure rate, OIDC error rate, discovery/JWKS refresh failures |
| Workspaces & members | tenancy, access | Tenants, Workspaces | `platform:tenant:*` | provisioning failures, orphan roles |
| Roles & permissions | access | Tenants (read), Security | `platform:tenant:read` | permission-denied spikes |
| Secrets | secrets | Integrations (metadata only) | `platform:secret:meta` | decrypt failures, rotation age |
| Connections & connectors | connectors | Connectors | `platform:connector:*` | test-connection failures, connector error classes |
| Ingestion | ingestion | Orchestration | `platform:run:read/retry` | rows/s, checkpoint lag, failed extractions |
| Pipelines & schedules | orchestration | Orchestration, Schedules | `platform:run:*`, `platform:schedule:*` | queue age, stuck runs, lease expiries, scheduler leader |
| Transformations | transformation | Orchestration | `platform:run:read` | model failures, duration regression |
| Data quality | quality | Orchestration (aggregate) | `platform:quality:read` | failed-test rate |
| Warehouse (Bronze/Silver/Gold) | warehouse | Warehouses | `platform:warehouse:*` | size, schema count, connection saturation, bloat |
| SQL workspace / gateway | query | Warehouses (running queries) | `platform:query:read/cancel` | query latency, rejects, timeouts, cancel rate |
| Catalog & lineage | metadata | Overview (health) | `platform:meta:read` | projection lag |
| Semantic layer | semantics | BI oversight | `platform:semantic:read` | compile failures |
| Dashboards | dashboards | BI oversight | `platform:dashboard:read` | widget error/latency, cache hit rate |
| AI features | ai | AI | `platform:ai:*` | token usage, provider errors, validation failure rate |
| Subscriptions | billing | Subscriptions | `platform:billing:*` | renewal pipeline, grace/suspension counts |
| Entitlements | billing | Entitlements | `platform:entitlement:*` | cache invalidation lag, denial rate |
| Usage metering | billing (usage) | Usage | `platform:usage:*` | event lag, duplicates, anomalies |
| Payments (SePay) | billing / integrations | Billing, Integrations | `platform:payment:*` | webhook failures, unmatched transfers, reconciliation diffs |
| Email notifications | email, notifications | Email | `platform:email:*` | bounce rate, send failures, queue age |
| File uploads/exports | files | File storage | `platform:file:*` | disk usage, orphan count |
| Audit log (tenant) | audit | Security | `platform:audit:read` | write failures |
| Outbox/queues | messaging | Queues & workers | `platform:queue:*` | outbox lag, dead letters, Redis health |
| Platform administration itself | platform_admin | Security, Staff | `platform:staff:*` | staff action volume, break-glass use |

A feature is **not done** until its row exists and each cell is implemented; the roadmap exit criteria check this map ([roadmap](../23-roadmap/implementation-roadmap.md)).

## Addendum: commercial and email administration

Domains 4–8 and 15 above are detailed in the [SaaS commercial system](../26-saas-commercial/README.md): [plan](../26-saas-commercial/05-platform-administration/plan-management-console.md), [feature](../26-saas-commercial/05-platform-administration/feature-management-console.md), [quota](../26-saas-commercial/05-platform-administration/quota-management-console.md), [usage](../26-saas-commercial/05-platform-administration/usage-management-console.md) and [override](../26-saas-commercial/05-platform-administration/entitlement-override-management.md) consoles. Additional coverage-map rows:

| Customer feature | Owning module | Admin surface | Permission | Monitoring / signal |
|---|---|---|---|---|
| Plan, subscription, plan changes | billing, entitlements | Plans, Subscriptions | `platform:plan:*`, `platform:subscription:*` | pending changes, migration progress, state counts |
| Entitlements and overrides | entitlements | Overrides, Explain view | `platform:entitlement:*` | override count/expiry, snapshot revision lag |
| Quotas and buckets | entitlements | Quota console | `platform:quota:*` | denials by dimension, near-limit workspaces, reservation age, drift |
| Usage ledger | metering | Usage console | `platform:usage:*` | aggregator lag, reconciliation discrepancies |
| Workspace ownership limit | tenancy | Quota console (user limits) | `platform:quota:write` | limit rejections, creation anomalies |
| Tenant email providers | email | Email ops | `platform:email:*` | provider health, auth failures, circuit state |
| Email templates and AI generation | email, ai | Usage console, AI | `platform:ai:*` | AI cost per workspace, validation failure rate |
| Payments (SePay) | billing | Payments / reconciliation | `platform:payment:*` | unmatched/partial queues, webhook failures, poll cursor lag |
