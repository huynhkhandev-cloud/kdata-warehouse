# Tenant UI: Email Settings

Route `/w/:workspace/settings/email` (permission `email:view`; management `email:manage_providers`).

## Sections

| Section | Content / actions |
|---|---|
| Providers | Cards for each connection (type icon, name, status, health, default badge, last test). Add provider → type picker showing only types allowed by plan (locked types show upgrade hint). Platform default shown as a read-only card ("KData default delivery") |
| Add/edit provider | Dynamic form from adapter `config_schema`; secret fields write-only with "••••c7f2 — Replace" control; **Test connection** button with result and sanitized diagnostics; **Save** only enabled after a successful test (or explicit "save as draft") |
| Sender identities | Per connection: sender name, sender email, reply-to, default language; verification status with DNS records table (copy buttons) and "Re-check" |
| Routing | Default provider selector; category table mapping category → provider list (drag order), fallback policy per category with plain-language risk notice for `allow_duplicate_risk` (disabled unless entitled) |
| Webhook setup | For providers with events: shows webhook URL, Basic auth credentials once (Postmark), and IP-allow-list note |
| Limits | Provider-specific limits and plan limits (providers count, sender domains, attachment size) |
| Logs | Deliveries table: time, category, template, recipient (masked), provider, state chip, provider message id, attempts; filters; detail drawer with attempt timeline; states labelled "Accepted by provider" vs "Delivered (confirmed)" |
| Analytics | Charts: accepted, failed, bounced, suppressed, pending; by provider/category/template; time ranges (basic vs advanced per entitlement) |
| Test email | Send test from a template to your own address |

## Behaviors

- Quota exhausted banner appears when `email.send:monthly_accepted` is out ("Sending paused until 15 Jan or upgrade"); settings and template editing stay fully usable.
- Locked features: fields visible but disabled with the minimum plan name from `remedies`.
- Credentials never re-displayed; rotation wizard; "Disable" and "Delete" with impact list (routing rules referencing it).
- Unsaved changes guard; optimistic locking via `updated_at`/ETag.
- All lists server-paginated; recipient search requires the exact address (hash match) to avoid enumeration.
- Accessibility: status text + icon, keyboard-operable drag ordering with alternative up/down buttons.
