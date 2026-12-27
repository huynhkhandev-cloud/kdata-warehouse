# Tenant UI: Subscription and Plan

Location: `/app` → Workspace settings → **Plan & billing** (permission `billing:view`; changes need `billing:manage`, default Owner). Never shows platform-internal data (costs, notes, other tenants, override reasons).

## Screens

| Screen | Content |
|---|---|
| Overview | Current plan name, pinned version label ("Starter — 2027-01 terms"), status chip (`active`, `renewal due`, `past due — grace until …`, `suspended`, `cancels on …`), next renewal date and amount, pay button when invoice open |
| Features | List of enabled features with limits (from the effective snapshot; tenant-visible dimensions only), grouped by category; locked features show "Available on Professional" with upgrade CTA |
| Usage | Per-feature meters ([usage dashboard](usage-and-quota-dashboard.md)) |
| Plans | Plan comparison from `GET /v1/plans`; upgrade/downgrade actions; shows what changes, proration amount, effective date, and **over-limit consequences** before confirmation |
| Add-ons | Catalogue and purchased add-ons (when supported) |
| Invoices & payments | Invoice list, status, QR payment panel (amount, bank, payment code, copy buttons, expiry), history of confirmed payments, receipts download |
| Cancellation | Cancel at period end, explanation of what happens to data, undo |
| Notifications | Banners for threshold warnings, renewal due, grace, suspension |

## States and messages

| Situation | UI |
|---|---|
| Free workspace | "Free plan" with upgrade CTA; no payment info needed |
| Invoice open | Persistent banner with Pay now (opens QR) |
| Payment received but not yet processed | "We received your transfer; confirming…" (from event state) |
| Underpaid | Shows remaining amount, same code |
| Past due / suspended | Clear list of what is restricted and what still works; one-click pay |
| Pending downgrade | Shows scheduled change with cancel option and checklist of items to reduce |

## Behaviors

- Everything is rendered from API responses; no entitlement logic in the client; stale data refreshed on focus and via SSE events (`subscription.updated`).
- Currency formatted VND without decimals; dates in workspace time zone with UTC tooltip.
- Accessibility: status not by color only; QR has text alternative with bank details.
- Role handling: Members see read-only plan/usage; Admins see usage; Owner manages.

## Errors

Quota/limit errors anywhere in the app use a shared component that reads the structured `error` (feature, used/limit, resets_at, remedies) and offers the right CTA ([enforcement policy](../02-policies/quota-enforcement-policy.md)).
