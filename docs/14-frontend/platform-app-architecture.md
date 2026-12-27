# Platform Administration Application (`/platform`)

A **separate** React 19 + TypeScript + Vite application (existing scaffold) for the SaaS operator's staff. It is deployed on its own origin (e.g. `platform.<domain>`), has its own session cookie scope, and talks only to `/v1/platform/*` endpoints ([admin inventory](../15-platform-administration/admin-feature-inventory.md), [roles](../15-platform-administration/platform-roles-and-access.md)).

## Why separate

Different audience, risk profile and release cadence; no customer-facing bundle carries admin code; origin separation limits CSRF/XSS blast radius; can be IP-restricted or placed behind an access proxy without touching the customer app.

## Route map

| Area | Routes |
|---|---|
| Auth | `/login` (staff identity + MFA), `/step-up` |
| Overview | `/` health, key KPIs, incidents |
| Tenants | `/tenants`, `/tenants/:id` (workspaces, members, usage, subscription, flags, audit) |
| Users | `/users`, `/users/:id` |
| Subscriptions | `/plans`, `/plans/:id`, `/subscriptions`, `/entitlements` |
| Billing | `/invoices`, `/payments` (SePay transactions, unmatched), `/reconciliation` |
| Usage | `/usage` meters, anomalies |
| Operations | `/runs`, `/queues`, `/dead-letters`, `/outbox`, `/schedules`, `/workers` |
| Warehouse | `/warehouses`, `/provisioning`, `/capacity` |
| Integrations | `/email` (deliveries, bounces, suppressions), `/redis`, `/sepay`, `/ai-providers` |
| Support | `/support/lookup`, `/impersonation` (break-glass), `/announcements` |
| Security | `/audit`, `/staff`, `/sessions`, `/flags` |
| System | `/config`, `/migrations`, `/jobs` |

## Folder structure (`platform/src`)

> **Superseded by [frontend code organization](../22-development-standards/frontend-code-organization.md)** ([ADR-038](../24-decisions/adr/ADR-038-engineering-standards-and-code-organization.md)): same feature-oriented shape as `/app`. Platform features: `auth`, `tenants`, `users`, `plans`, `features`, `quotas`, `usage`, `overrides`, `subscriptions`, `payments`, `email-ops`, `operations`, `warehouses`, `integrations`, `support`, `security`, `system`, `overview`. Shared design tokens decision is below.

## Shared code policy

`/app` and `/platform` must not import from each other. Common UI tokens/components are either (a) duplicated deliberately and kept small, or (b) extracted into a workspace package `packages/ui` when the monorepo tooling (pnpm workspaces) is introduced. **Recommendation: start with (a)**; revisit when duplication exceeds ~15 components. **[R]**

## Security specifics

| Control | Detail |
|---|---|
| Staff identity | Separate staff accounts (not customer users); MFA mandatory; KAuth OIDC as staff IdP is an option **[U]** |
| Session | Short idle timeout (30 min), absolute 8 h, re-auth for destructive actions |
| Permission-driven UI | Menu and actions hidden by permission; server enforces |
| Dangerous actions | Confirm dialog with typed target name, reason field mandatory, recorded in platform audit log |
| Impersonation | Read-only by default, time-boxed, banner visible, tenant notified per policy |
| Data minimization | Customer data (rows) never shown; metadata and aggregates only; support views mask PII |
| CSP | Strict CSP, no third-party scripts, no inline script (nonce) |
| Tests | Role-matrix tests for every route/action; e2e for break-glass |
