# Platform Staff Roles and Access

Platform staff are a **separate identity population** from tenant users, with separate roles, sessions and audit. A tenant role never grants platform access, and platform staff have no implicit access to tenant data.

## Roles **[R]**

| Role | Purpose | Notable permissions |
|---|---|---|
| `platform.super_admin` | Break-glass owner; ≤ 2 people | all, including staff management, config; every use alerts |
| `platform.operator` | Runs the platform | queues, runs, outbox, dead letters, workers, provisioning, feature flags |
| `platform.billing_admin` | Revenue operations | plans, subscriptions, invoices, payments, reconciliation, credits |
| `platform.support` | Customer support | tenant/user lookup, read-only usage and run status, resend emails, announcements; impersonation request |
| `platform.security_auditor` | Read-only compliance | audit logs, sessions, access reviews, exports |
| `platform.analyst` | Business insight | aggregate usage/revenue dashboards (no tenant identifiers beyond id if policy says) |

Permission strings follow `platform:<domain>:<action>` (e.g. `platform:tenant:suspend`, `platform:billing:adjust`, `platform:queue:replay`).

## Access controls

| Control | Rule |
|---|---|
| Authentication | Dedicated staff login + MFA (TOTP or WebAuthn **[U]** depending on S3); no password-only access |
| Network | Platform origin optionally restricted by IP allow-list or access proxy; endpoints under `/v1/platform/*` reject customer sessions |
| Least privilege | Roles composed of permissions; no wildcard grants except `super_admin` |
| Four-eyes | Destructive/financial actions (delete tenant, manual credit above threshold, plan price change) require a second approver |
| Break-glass | Access to tenant metadata beyond role needs a ticketed, time-boxed grant (default 1 h), reason mandatory, tenant notified per contract, auto-expire |
| Impersonation | Opens a read-only session scoped to one workspace, never exposes passwords/secrets, cannot run queries returning row data unless tenant has granted support access |
| Customer data | Warehouse contents are never accessible to staff by default; support access flag is tenant-controlled |
| Audit | Every platform action writes `platform_audit` (actor, role, action, target, reason, request id, before/after hash, outcome); append-only table, shipped to external log sink **[R]**; audit of audit-log access |
| Session | Short TTL; revoke on role change; concurrent-session limit |
| Onboarding/offboarding | Staff added only by super_admin with approval; quarterly access review report |

## Matrix: role × domain (R = read, W = write, A = approve)

| Domain | operator | billing_admin | support | security_auditor | analyst |
|---|---|---|---|---|---|
| Tenants & workspaces | R/W (suspend) | R | R | R | R (agg) |
| Users | R | R | R/W (unlock, resend) | R | – |
| Plans & entitlements | R | R/W/A | R | R | R |
| Subscriptions & invoices | R | R/W/A | R | R | R (agg) |
| Payments & reconciliation | R | R/W | R | R | – |
| Usage & metering | R | R | R | R | R |
| Runs, queues, outbox | R/W/replay | – | R | R | – |
| Warehouses & provisioning | R/W | – | R | R | – |
| Email deliveries/suppressions | R/W | – | R/W (resend) | R | – |
| Feature flags & config | R/W/A | – | – | R | – |
| Audit logs | R (own domain) | R (own) | R (own) | R all | – |
| Staff management | – | – | – | R | – |

Implementation reference: [authorization](../03-saas-foundation/authorization.md) for the permission engine reuse; tables in [operational database](../18-database/operational-database.md) (`platform_*`).
