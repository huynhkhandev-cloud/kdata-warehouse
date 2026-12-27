# Email Template Management

Tenant-owned, versioned templates with a safe variable system. Builds on the logic-less renderer in [email template engine](../../17-storage-and-messaging/email-template-engine.md): that document's "admins can only preview/activate versions" rule applies to **platform system templates**; **workspace templates are now tenant-authored** (this page supersedes the "tenant-branded Phase 3" remark).

## Entities

| Entity | Fields / rules |
|---|---|
| `email_template` | `id`, `workspace_id`, `key` (unique per workspace), `name`, `description`, `category`, `status` (`active`, `archived`), `default_locale`, `created_by`; `UNIQUE(workspace_id, key)` |
| `email_template_version` | `id`, `template_id`, `number`, `state` (`draft`, `published`), `locale`, `subject_tpl`, `html_tpl`, `text_tpl`, `variables_schema jsonb`, `sender_display_name`, `content_hash`, `created_by`, `source` (`manual`, `ai`, `restore`, `import`), `ai_record_id`, `change_note`; published versions immutable |
| `email_template_binding` | Which template (per locale) is the **default for a system event/category** in this workspace: `workspace_id`, `category`, `template_id`, `locale` |
| `email_variable_definition` | Registry of variables (below) |

Locale variants are separate versions sharing a `template_id` with different `locale`; the count of distinct locales is governed by `email.template:max_locales_per_template`.

## Operations

| Operation | Rules |
|---|---|
| Create / edit | Edits create or update a **draft**; publishing makes an immutable version; `max_active_templates` enforced via gauge limit at create/unarchive |
| Duplicate | Copies latest published version into a new template draft |
| Archive | Hidden from pickers; bindings must be re-pointed first (or revert to system default); archived templates do not count as active |
| Delete | Soft delete → purge after retention (30 days); blocked while bound; versions referenced by deliveries retained as hashed snapshots until delivery retention ends |
| Preview | Server-side render with sample or user-supplied variables; HTML shown in a sandboxed iframe (`sandbox`, no scripts) using sanitized output |
| Test send | To the acting user's verified address only ([config](tenant-provider-configuration.md)) |
| Version history | Retain up to `max_versions_retained` (oldest unpublished/unbound versions pruned; the active and last-bound versions are never pruned) |
| Restore | Creates a new version copying an older one (never rewinds history) |
| Defaults | `email_template_binding` per category/locale; missing binding → system template |
| Localization | Resolve by recipient/workspace locale → template default locale → system fallback |
| Organization | Categories (extensible registry), name search, tags |

## Variables

Variables are **registered by the module that owns the data** (`email_variable_definition(key, owner_module, type, description, sensitive, example, categories[])`), so tenants cannot reference arbitrary internal data:

| Key | Owner | Type |
|---|---|---|
| `workspace.name` | tenancy | string |
| `user.name`, `user.email` | identity | string |
| `invitation.url`, `invitation.expires_at` | access | url, datetime |
| `subscription.plan_name`, `subscription.expires_at` | billing | string, datetime |
| `pipeline.name`, `pipeline.run_status`, `pipeline.run_url` | orchestration | string, enum, url |
| `quota.feature`, `quota.used`, `quota.limit`, `quota.resets_at` | entitlements | … |

Each **category** declares required and allowed variables; the template's `variables_schema` is the subset it uses. Sending validates the supplied variable map against the schema (types, required, max lengths); unknown variables in the template text are a **publish-time error**, missing values at send time are a **permanent failure** (`validation`).

Syntax is the same logic-less subset: `{{ var }}` escaped by context, conditionals `{{#if}}`, loops `{{#each}}`; no expressions, no function calls, no includes. URLs rendered in `href`/`src` are scheme-checked (`https`, `mailto`).

## Rendering and safety pipeline

1. Parse template → AST; verify variable references ⊂ registry ∩ category allow-list.
2. **Sanitize HTML at save time** (allow-list: structural tags, tables, inline styles of safe properties, `a[href]`, `img[src]` from https or workspace assets; **strip** `script`, event handlers, `iframe/object/embed/form`, `style` with `url()` to non-https, `javascript:`/`data:` URLs except images where allowed). A hand-written allow-list sanitizer is required in Blood (no library known) **[U]**, fuzz-tested (S7).
3. At render: escape variable values by context (HTML text, attribute, URL, plain text); enforce size caps (HTML ≤ 200 KB, subject ≤ 255 chars, no CR/LF in subject/headers).
4. Generate the text part from `text_tpl` (required; AI/auto-derive from HTML if empty).
5. Output `{subject, html, text}`; render errors surface the missing/invalid variable path without data leakage.

## Rendering tests

Per template at publish: render against the schema's `example` values and a hostile-values fixture (script tags, quotes, long strings, RTL text); results must be valid and safe; golden snapshots for system templates.

## Permissions

`email_template:read|write|publish|delete`; AI actions need `email_template:write` + feature entitlement.
