# Tenant Email Architecture

Extends the platform-level email design ([cloudflare-email](../../16-integrations/cloudflare-email.md), [template engine](../../17-storage-and-messaging/email-template-engine.md), [outbox](../../17-storage-and-messaging/outbox-and-queue.md)). Previously email was a single platform-owned channel. Now **each workspace owns its email configuration, templates, logs and quotas**; the platform default provider is only the Free/fallback path.

## Module decomposition (all inside `email` plus collaborators)

```mermaid
flowchart TB
  subgraph email module
    API[Settings / template / delivery API]
    ROUTE[Routing engine]
    REND[Template renderer + sanitizer]
    DEL[Delivery orchestrator]
    PAD[Provider adapters: cloudflare, postmark, smtp, http_generic, platform_default]
    EVT[Provider event ingestion]
  end
  GATE[EntitlementGate]
  SEC[secrets module]
  AIM[ai module: provider abstraction]
  MET[metering]
  OB[(outbox)]
  W[Shared worker]
  API --> GATE
  ROUTE --> PAD
  DEL --> ROUTE --> PAD
  PAD --> SEC
  API --> AIM
  DEL --> GATE --> MET
  OB --> W --> DEL
  EVT --> DEL
```

No separate mail service: delivery runs in `kdata --role=worker` ([ADR-037](../../24-decisions/adr/ADR-037-shared-background-processing-strategy.md)).

## Send path (summary)

1. A module (invitations, billing, pipelines, quota alerts…) calls `EmailService.send(ctx, category, template_key, recipient, variables, idempotency_key)`.
2. Use case: resolve template (workspace override → system default), validate variables against the template's schema, render preview-safe content, **reserve** `email.send:monthly_accepted` (skipped for protected categories), insert `email_delivery(state=queued)` + outbox `email.delivery.requested` in one transaction.
3. Worker consumes: loads delivery, routes (provider order), decrypts credentials just-in-time, calls adapter, records attempt, commits/releases reservation, updates state, emits events.
4. Provider webhooks/polls update delivery events later ([lifecycle](email-delivery-lifecycle.md)).

## Tenant isolation

Every email table has `workspace_id` (and `tenant_id`); repositories require `AccessContext`; secrets are encrypted with a workspace-bound key context; workers rebuild context from `delivery.workspace_id`, never from message fields; provider webhook endpoints resolve the workspace from an **unguessable per-connection token** in the path and verify provider-specific authentication ([security](email-security-and-observability.md)).

## Entitlement packaging

Feature keys and independent dimensions (data, not code). The matrix below is the brief's **illustrative** packaging, expressed as plan seed values; real values are a product decision **[U]**.

| Feature:dimension | Free | Starter | Professional | Enterprise |
|---|---|---|---|---|
| `email.send:enabled` (platform default provider) | ✔ | ✔ | ✔ | ✔ |
| `email.custom_provider:enabled` | ✘ | ✔ (limited) | ✔ | ✔ |
| `email.custom_provider:allowed_types` (set) | – | `cloudflare`, `postmark` | + `smtp`, `http_generic` | all |
| `email.send:max_providers` | 0 | 1 | 5 | configurable |
| `email.send:max_sender_domains` | 1 (platform domain identity only) | 3 | 10 | configurable |
| `email.send:monthly_accepted` | small | medium | large | contract |
| `email.send:daily_max` | small | medium | large | contract |
| `email.send:max_attachment_bytes` | 0 (no attachments) | 2 MB | 10 MB | contract (≤ provider limit) |
| `email.template:max_active_templates` | few | many | many | contract |
| `email.template:max_versions_retained` | 5 | 20 | 50 | configurable |
| `email.template:max_locales_per_template` | 1 | 3 | 10 | configurable |
| `email.ai_template_generation:monthly_requests` | 5 | limited | larger | configurable |
| `email.ai_template_generation:monthly_tokens` | small | limited | larger | configurable (shares `ai.tokens.monthly` where declared) |
| `email.analytics:level` (config: `basic`/`advanced`) | basic | basic+ | advanced | advanced |
| `email.routing:custom_enabled` | ✘ | ✘ | limited (category routing) | ✔ |
| `email.routing:fallback_enabled` | ✘ | ✘ | ✔ | ✔ |

Each row enforces independently: exhausting `monthly_accepted` does **not** disable template editing or AI generation (acceptance #12–#14).

## Categories

Extensible registry `email_category(key, label, protected, default_template_key, requires_variables[])`: `welcome`, `email_verification` (protected), `password_reset` (protected), `invitation`, `workspace_notification`, `pipeline_execution`, `pipeline_failure`, `subscription_notification` (protected), `payment_notification` (protected), `quota_warning` (protected), `usage_limit_reached` (protected), `security_notification` (protected), `custom_transactional`. Modules register categories like features. "Protected" means platform-funded, sent via the platform provider (identity of the sender: platform), because a tenant's quota exhaustion or broken provider must not block security/billing communication.

> User-facing authentication emails of the **tenant's own users** (e.g. invitations from Workspace A) can use Workspace A's provider and branding; *platform account* emails (the person's KData sign-in verification) always use the platform provider.

## What is tenant-owned vs platform-owned

| Tenant-owned | Platform-owned |
|---|---|
| Provider connections, sender identities, routing, templates + versions, deliveries/events (logs), analytics, suppression list per workspace | Platform default provider credentials, protected-category templates (tenant may only brand them), global suppression/abuse lists, provider catalogue |

## Open issues

SMTP client implementation in Blood ([smtp](custom-smtp-integration.md)); Cloudflare per-workspace sender domain onboarding when using the **platform** Cloudflare account **[U]**; HTML sanitizer implementation ([security](email-security-and-observability.md)).
