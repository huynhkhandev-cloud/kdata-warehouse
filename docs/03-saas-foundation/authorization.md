# Authorization — RBAC with Resource Grants

## Principles

1. Permissions are **data**, defined in a registry (`resource:action`). Code checks permission keys through one `authorize(context, permission, resource?)` function; no hardcoded role names in use cases.
2. Roles are sets of permissions. Built-in roles are immutable templates; organizations may create custom roles from the permission registry.
3. Decision = tenant-level permission **OR** resource-level grant, then entitlement check, then policy conditions (for example, "Gold only").
4. Evaluation happens in the backend at the API edge *and* again in the application layer for sensitive operations (defense in depth).

## Evaluation order

```mermaid
flowchart TD
  A[Request] --> B{Session valid, tenant status active?}
  B -- no --> X[401/403]
  B -- yes --> C{Membership in context tenant?}
  C -- no --> X
  C -- yes --> D{Permission via role or resource grant?}
  D -- no --> X
  D -- yes --> E{Entitlement and quota allow?}
  E -- no --> Y[402/403 with entitlement key]
  E -- yes --> F{Policy conditions: layer, row filters, SSO enforcement}
  F -- no --> X
  F -- yes --> G[Allow + audit if sensitive]
```

## Built-in workspace roles **[R]**

| Role | Intent |
|---|---|
| Owner | Everything including delete workspace, billing, roles |
| Admin | Members, roles, connections, settings; no ownership transfer or deletion |
| Data Engineer | Connections, pipelines, transformations, all layers, quality, publish pipeline versions |
| Data Analyst | Read Silver and Gold, SQL, semantic models, metrics, dashboards, AI |
| Analyst | Read Gold, query, build dashboards on existing metrics |
| Viewer | View shared dashboards, filters, allowed exports |
| Billing Manager | Subscription, invoices, payments, usage; no data access |
| Custom | Any permission subset; cannot exceed permissions of its creator |

Whether every organization needs every role is **not assumed**: roles are templates seeded per tenant and can be hidden.

## Permission registry (initial)

| Domain | Permissions |
|---|---|
| Workspace | `workspace:view`, `workspace:update`, `workspace:delete`, `member:manage`, `role:manage` |
| Data sources | `connection:view`, `connection:create`, `connection:update`, `connection:test`, `connection:delete`, `credential:manage` |
| Pipelines | `pipeline:view`, `pipeline:create`, `pipeline:edit`, `pipeline:run`, `run:cancel`, `run:retry`, `schedule:manage`, `pipeline:publish` |
| Warehouse | `warehouse:browse:bronze`, `warehouse:browse:silver`, `warehouse:browse:gold`, `dataset:view`, `dataset:preview`, `query:execute`, `query:save`, `data:export`, `schema:manage`, `dataset:delete` |
| Semantic | `semantic:view`, `semantic:create`, `semantic:edit`, `metric:create`, `metric:publish`, `metric:certify`, `metric:deprecate` |
| Dashboards | `dashboard:view`, `dashboard:create`, `dashboard:edit`, `dashboard:publish`, `dashboard:share`, `dashboard:export`, `dashboard:delete` |
| AI | `ai:use`, `ai:generate_sql`, `ai:generate_dashboard`, `ai:generate_metric`, `ai:provider:manage`, `ai:usage:view` |
| Billing | `billing:view`, `billing:manage`, `invoice:view`, `payment:manage`, `usage:view` |
| Email (added) | `email:view`, `email:manage_providers`, `email:manage_templates`, `email:publish_templates`, `email:send_test`, `ai_email:use` ([commercial system](../26-saas-commercial/07-technical-design/security-model.md)) |

Bronze, Silver and Gold browse permissions are separate so a Viewer-style role can be limited to Gold. The query gateway maps a permission to a **schema allowlist** for the role it uses ([query-gateway](../07-data-workspace/query-gateway.md)).

## Resource-level grants

`resource_grant(tenant_id, resource_type, resource_id, principal_type, principal_id, permission)` supports sharing a dashboard with a user or team and restricting a connection to certain engineers. Grants only *add* access inside the tenant; they never cross tenants. Explicit deny is not in v1 (complexity); restricted resources are modeled by *not* granting.

## Staff authorization

Platform staff use a separate permission registry and role set ([platform-roles-and-access](../15-platform-administration/platform-roles-and-access.md)). Staff permissions never imply tenant data permissions.

## Audit

Permission-sensitive decisions (denials of sensitive actions, role changes, grants, exports, break-glass) are written to the audit log with actor, context, permission, resource and outcome.
