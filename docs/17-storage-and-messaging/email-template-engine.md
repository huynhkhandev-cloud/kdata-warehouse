# Email Template Engine

> **Scope update.** This engine renders both platform system templates and **tenant-authored, versioned templates** with a registered variable system and HTML sanitization; see [template management](../26-saas-commercial/04-email-management/email-template-management.md). The statement below that admins may only activate versions applies to system templates.

A small, safe, in-house template renderer so emails can be versioned, previewed, localized and tested without arbitrary code execution.

## Template model

`email.template(key, version, locale, subject_tpl, html_tpl, text_tpl, variables_schema, status)`. Templates are stored in the repository as files under `api/modules/email/templates/<key>/<locale>/{subject.txt,body.html,body.txt}` and registered at deploy time; platform admins may only **preview and activate** versions, not author arbitrary HTML in production (reduces injection and review burden). Tenant-branded templates (logo, accent color, footer) are Phase 3 via constrained theme variables.

## Syntax

Logic-less subset: `{{ var }}` (HTML-escaped by default), `{{{ var }}}` unsafe is **disabled**, `{{#if flag}}…{{/if}}`, `{{#each items}}…{{/each}}`, `{{t "key"}}` for translated fragments, partials `{{> header}}`. No expressions, no function calls, no includes by path. Variables are validated against `variables_schema` before rendering; missing required variables fail the job as `permanent` (visible in admin).

## Rendering pipeline

1. Select template by `(key, locale)` with fallback to `en`.
2. Validate variables; format money (VND without decimals), dates by recipient/workspace time zone.
3. Render subject (plain, strip newlines), HTML (escape-all), text part (always generated; plain-text is mandatory for deliverability).
4. Inline CSS at build time (pre-inlined templates; no runtime CSS inliner).
5. Attach links: all URLs generated from config base URL + signed tokens; tracking pixels are not used by default (privacy).
6. Output `{subject, html, text}` → email worker call.

## Quality and safety

| Control | Detail |
|---|---|
| Snapshot tests | Each template + locale rendered with fixtures, compared to golden files; HTML validated for size (< 100 KB) and basic lint |
| Escaping tests | Variables containing `<script>`, quotes, URLs must be escaped |
| Preview | Admin and developer preview endpoint with fixture data; never sends |
| Accessibility | Semantic structure, alt text, minimum contrast, text version parity |
| Unsubscribe | Transactional only; marketing mail is out of scope; security/billing mail cannot be unsubscribed, but notification categories (digests) can |
| i18n | Message catalogs per locale; plural rules minimal (en, vi) |
| Versioning | Template version recorded on each delivery for audit |

Integration: [Cloudflare email](../16-integrations/cloudflare-email.md); events from [outbox](outbox-and-queue.md).
