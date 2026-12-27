# Tenant Provider Configuration

## Concepts

| Entity | Purpose |
|---|---|
| `workspace_email_provider` (connection) | One configured provider instance for a workspace: `id`, `workspace_id`, `provider_key`, `name`, `status` (`draft`, `active`, `disabled`, `error`), `is_default`, `config jsonb` (non-secret), `secret_id` (reference), `health` (`unknown`, `healthy`, `degraded`, `down`), `last_tested_at`, `webhook_token`, `created_by` |
| `email_sender_identity` | `connection_id`, `from_email`, `display_name`, `reply_to`, `domain`, `verification_state` (`unverified`, `pending`, `verified`, `failed`), `dns_records jsonb`, `default_language`, `is_default` |
| `email_routing_rule` | `workspace_id`, `category` (or `*`), ordered `connection_ids`, `fallback_policy` |

## Configuration lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft: create (secrets stored)
  draft --> active: validate + test ok + entitlement ok + enabled
  active --> disabled: admin disables / plan downgrade
  active --> error: auth failures exceed threshold
  error --> active: re-test ok
  disabled --> active: enable (entitlement re-checked)
  active --> [*]: delete (soft; secrets scheduled for destruction)
```

## Operations (authorized: `email:manage` permission; see [security](email-security-and-observability.md))

| Operation | Behavior |
|---|---|
| Select provider and create connection | Gate: `email.custom_provider:enabled`, provider type ∈ `allowed_types`, count < `email.send:max_providers`. Form is generated from the adapter's `config_schema` |
| Update credentials | Write-only fields; saving creates a **new secret version**; old version retained for rollback until the new one passes a test, then destroyed after a window |
| Test configuration | `validate_config` then `test_connection`; the test never sends to arbitrary addresses (see below); result stored (sanitized) |
| Verify sender/domain | `verify_sender` where supported (Postmark Domains API using the account token if tenant provides it; else show DNS records and manual verify via test email); Cloudflare per their requirements **[U]** |
| Sender name / email / reply-to / default language | Stored on `email_sender_identity`; sender email must belong to a verified identity of that connection to be selectable (platform default connection offers only the platform domain) |
| Enable/disable | Disabled connections are skipped by routing; deleting is blocked while referenced by routing rules (or requires reassignment) |
| Default provider | Exactly one default per workspace (`UNIQUE (workspace_id) WHERE is_default`); initial default is the platform provider |
| Multiple connections | Allowed up to `max_providers` |
| Provider per category | Routing rules (`email.routing:custom_enabled`) |
| Test email | Sends a fixed test template to the **acting user's verified address** (or an address in an allow-list the admin confirmed by link) → prevents using test endpoint as spam relay; counts toward quota (separate low-cost `email.test` rate limit, 10/h) |

## Examples (isolation)

| Workspace | Connection | Sender |
|---|---|---|
| A | Cloudflare Email Service | `notifications@company-a.com` |
| B | Postmark | `system@company-b.com` |
| C | Custom SMTP | `noreply@company-c.com` |

A's token, B's token and C's SMTP password live in three separate secrets, each bound to its workspace; no API can enumerate or return them; routing for each workspace only references its own connection ids (enforced by composite FKs `(workspace_id, connection_id)`).

## Credential rotation

`RotateCredentials`: submit new secret → test against the provider → atomically switch `secret_id`→new version → keep previous version `rollback_until = now + 24h` → destroy. Rotation reminders (age > 180 days) as a quota-free notification. Failure auto-reverts.

## Config validation rules

Email syntax and domain checks; SMTP port/security combos; generic HTTP URL policy; maximum field lengths; secrets non-empty; sender domain not on platform deny-list (e.g. platform's own domains cannot be claimed by tenants); IDN normalization.

## Plan downgrade

Connections of provider types no longer allowed, or exceeding `max_providers`, are set `disabled` (not deleted) in a deterministic order (newest first beyond the limit); default falls back to platform; owners notified ([plan change](../02-policies/plan-change-and-migration.md)).
