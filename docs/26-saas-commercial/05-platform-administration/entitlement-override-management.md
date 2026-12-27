# Platform Console: Entitlement Overrides, Grants and Contracts

Implements the audited exception layer from [add-ons and overrides](../01-domain-model/addons-and-enterprise-overrides.md).

## Capabilities (required list)

| Need | Mechanism |
|---|---|
| Assign or override a plan for a workspace | Subscription admin action: set `plan_version_id` with reason; creates `SubscriptionEvent(admin_assigned)`; optional end date; entitlement recompute |
| Grant temporary entitlements | `entitlement_grant` with expiry (≤ 90 days default) |
| Revoke entitlements | Revoke grant/override (`revoked_at`), or `deny` override |
| Custom enterprise entitlements | Contract record + custom plan version, four-eyes |
| Override ownership limit for a user | User-scope override of `user.workspaces.owned.max` |
| Inspect effective entitlements | "Explain" view: each dimension's effective value with provenance chain and conflicts |
| Review enforcement | Link to [quota console](quota-management-console.md) events |
| Audit | Every change in `platform_audit` + `subscription_event`; cannot be edited; searchable by actor/workspace/key |

## Workflow

```mermaid
flowchart LR
  R[Request: ticket id + reason] --> C[Create override/grant draft]
  C --> V[Validate: dimension exists, bounds, no conflict]
  V --> A{Four-eyes needed?}
  A -- yes --> AP[Second admin approves]
  A -- no --> AC[Activate]
  AP --> AC
  AC --> INV[Invalidate snapshot + audit + notify]
  AC --> EXP[Expiry timer -> auto revoke -> invalidate]
```

Four-eyes required when: value exceeds 5× plan allowance, permanent (no expiry), financial effect (free upgrade longer than 30 days), or `deny` on paid workspaces. Operators with only `support` role may *request*, not approve.

## Safeguards

- Overrides cannot exceed platform hard caps.
- `reason` and `ticket_ref` mandatory; free text sanitized; shown to the customer only as "granted by KData".
- Expiring items listed in a daily digest for operators; customers notified before temporary entitlements end (email category `subscription_notification`).
- Bulk overrides (incident compensation) require a selector, dry-run, and approval; each affected workspace gets its own audit row.
- Impersonation is not required to apply overrides.

## Customer visibility

Tenants see the *effect* (e.g. "Temporary: +1,000 emails until 2027-02-01") but not internal reasons/tickets ([tenant UI](../06-tenant-experience/subscription-workspace-ui.md)).
