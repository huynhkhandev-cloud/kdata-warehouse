# Free Plan Policy and Workspace Provisioning

## Policy

1. Every new workspace automatically receives the **current published Free plan version** with no payment information.
2. The Free plan is a normal plan in the catalogue (`plan.key = free`), not a code path. Its values are data ([plans](../01-domain-model/plans-and-plan-versions.md)). Illustrative values (not final): 100 emails/month, 5 AI template generations/month, 3 dashboards, 2 connections, 100 pipeline runs/month, 1 GB storage **[U]**.
3. A workspace must **never exist without an entitlement context**: provisioning is transactional.
4. Free subscriptions have no payment lifecycle; they renew automatically each period (anchor = creation day) so monthly buckets reset ([reset](quota-reset-and-rollover.md)).
5. Free is also the **landing plan** after expiry or cancellation ([subscription lifecycle](../01-domain-model/subscription-lifecycle.md)). Free-plan abuse controls (email verification before provisioning external effects, creation rate limits, ownership limit) apply.

## Provisioning workflow

```mermaid
sequenceDiagram
  participant API as CreateWorkspace use case
  participant PG as Operational DB (one transaction)
  participant OB as Outbox
  participant W as Worker
  API->>PG: BEGIN
  API->>PG: lock owner row; check ownership limit (ADR-030)
  API->>PG: INSERT workspace(state=provisioning), owner membership
  API->>PG: INSERT workspace_subscription(Free pinned, state=active)
  API->>PG: INSERT subscription_event(provisioned)
  API->>PG: compute entitlement_snapshot rev 1
  API->>PG: INSERT resource_bucket rows (current period) per bucket dimension
  API->>PG: INSERT default settings (email: platform default provider, notification prefs)
  API->>PG: INSERT outbox(workspace.created, warehouse.provision.requested)
  API->>PG: COMMIT
  W->>W: provision warehouse schemas/roles (idempotent)
  W->>PG: workspace.state = active
```

- Everything entitlement-related is **one local transaction** (all in the operational DB), so there is no window with a workspace but no subscription. This is the "atomic" half of the requirement.
- Warehouse provisioning touches another database and so is the **recoverable, idempotent** half: workspace remains `provisioning` (usable for settings, not data features) until the worker succeeds; a retry job resumes stuck provisioning ([failure recovery](../07-technical-design/failure-recovery.md)).
- A repair job (`entitlements.repair_missing_context`) finds workspaces lacking a subscription/snapshot/buckets (should never occur) and provisions Free idempotently, raising an alert. Constraints make the gap detectable: `workspace.current_subscription_id NOT NULL` once `state <> 'provisioning'`.
- Idempotency: `CreateWorkspace` accepts a client `Idempotency-Key`; unique `(owner_user_id, idempotency_key)` prevents duplicates on retry.

## Defaults initialized

| Item | Default |
|---|---|
| Subscription | Free, pinned version, `active`, period [now, +1 month) |
| Entitlements | Snapshot rev 1 from the Free version |
| Buckets | One row per bucket dimension for the current period |
| Email | Provider = platform default; sender display = workspace name on the platform domain; categories mapped to default templates (system defaults) |
| Notifications | Quota warning thresholds from policy; owner receives them |
| AI | Entitlement-controlled; none consumed |

## Free-plan version changes

The platform may publish a new Free version; existing free workspaces stay pinned until a **free-plan migration** is run with notice ([plan change](plan-change-and-migration.md)); reductions require ≥ 30 days notice **[R]**.

## Not allowed

Hardcoding any Free quota in application code or migrations other than seed data; creating a workspace in two non-atomic steps; blocking workspace usability on payment.
