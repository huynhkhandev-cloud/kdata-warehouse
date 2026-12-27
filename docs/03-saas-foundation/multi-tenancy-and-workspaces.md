# Multi-Tenancy, Workspaces and Organizations

> **Amended.** A user may own up to 3 workspaces; each workspace has its own subscription and entitlements ([ADR-030](../24-decisions/adr/ADR-030-workspace-ownership-limit-enforcement.md), [concepts](../26-saas-commercial/01-domain-model/concepts-and-glossary.md#amendments-to-earlier-documents)). The "one workspace per tenant in v1" statement below is superseded.

## Model

```mermaid
erDiagram
  USER ||--o{ MEMBERSHIP : has
  TENANT ||--o{ MEMBERSHIP : has
  TENANT ||--|{ WORKSPACE : owns
  TENANT ||--|| BILLING_ACCOUNT : billed_by
  TENANT { uuid id  string kind "personal|organization"  string status }
  WORKSPACE { uuid id  uuid tenant_id  string slug  string status }
  MEMBERSHIP { uuid user_id  uuid tenant_id  uuid role_id  string status }
```

| Concept | Definition | Rules |
|---|---|---|
| **User** | A person with one internal identity | Owns exactly one personal tenant (BR-001) |
| **Tenant** | Ownership, billing and policy boundary; `kind` is `personal` or `organization` | Subscription and entitlements attach here |
| **Workspace** | Data environment inside a tenant | v1 creates one default workspace; schema design allows more |
| **Membership** | User ↔ tenant with a role | Personal tenants have a single Owner membership |
| **Team** | Optional grouping of members for grants | Phase 3 |

A user's *context* is (tenant, workspace). The context is selected at sign-in and when switching, and is stored **in the server session**. A request header such as `X-Workspace` may *request* a switch, but the server checks membership before honoring it. Client-supplied identifiers are never proof of access (rule from brief; BR-004).

## Isolation layers

| Layer | Mechanism **[R]** |
|---|---|
| Application | Every use case receives an `AccessContext` (user, tenant, workspace, permissions) built by the access module. Repositories require it as a parameter and add `tenant_id` predicates; there is no repository method without it. |
| Operational PostgreSQL | `tenant_id` on every tenant-owned table, composite foreign keys that include `tenant_id`, and **Row-Level Security** enabled as a second line of defense using `SET LOCAL app.tenant_id`. The application role is not a table owner, so RLS is not bypassed. |
| Warehouse | Schema-per-workspace and role-per-workspace ([tenant-isolation](../06-warehouse/tenant-isolation.md)). |
| Connectors | Connection rows are workspace-owned; secrets are encrypted with a key context that includes the tenant id (a copied ciphertext does not decrypt for another tenant). |
| Pipelines and runs | Workspace-owned; workers load the run, derive the access context from the run's owner snapshot, and use only that workspace's warehouse role. |
| Semantic layer and dashboards | Workspace-owned definitions; compiled SQL always targets only the workspace's schemas through the gateway. |
| AI context | The metadata graph is traversed with the caller's access context; nothing outside the workspace is retrievable. |
| Files | Directory layout and metadata include tenant and workspace; access goes through an authorized API only. |
| Billing | Billing account per tenant; usage events carry tenant id; payment matching never crosses tenants. |
| Queue messages | Every message envelope carries `tenant_id`; handlers rebuild context from the id, not from message-supplied permissions. |

## Lifecycle

States for a tenant: `active → suspended → pending_deletion → deleted`. `suspended` blocks API, pipelines and queries for tenant users (BR-016). `pending_deletion` has a retention delay (default proposal 30 days **[R]**) before warehouse schemas, files and secrets are destroyed. Billing and audit records follow their own retention (BR-015).

## Organization and personal differences

| Aspect | Personal | Organization |
|---|---|---|
| Members | One | Many, with roles |
| SSO policy | Not applicable | Optional organization OIDC, enforceable |
| Plans | Free, Individual | Organization (seat-based or fixed), Enterprise |
| Billing manager | The owner | A dedicated role is allowed |
| Conversion | A personal workspace cannot become an organization; data can be exported/imported between workspaces (Phase 4) | — |
