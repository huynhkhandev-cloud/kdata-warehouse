# Tenant UI: Email Template Editor

Route `/w/:workspace/email/templates` and `/:id/edit`. Manual editing is **always available** when `email.template` is entitled, independent of AI quota.

## Layout

```text
┌ Template list (category filter, search, status) ┐
├ Editor ─────────────────────────────────────────┤
│  Toolbar: Version ▾ | Locale ▾ | Save draft | Publish | Test send | AI ✨
│  ┌ Subject ┐  ┌ Preview (sandboxed iframe, desktop/mobile toggle) ┐
│  ├ HTML/blocks editor ┤  ├ Variables panel (registry, insert, sample values) ┤
│  └ Plain-text part ┘  └ Validation panel (missing vars, links, size, a11y hints) ┘
└──────────────────────────────────────────────────┘
```

## Editing modes

1. **Block editor** (default): sections (header, text, button, image, divider, footer) generating table-based responsive HTML; tenants "never write HTML manually".
2. **HTML source mode** (advanced, behind permission): code editor with the sanitizer's allow-list feedback; saving sanitizes and shows what was removed.
3. **Text part**: auto-derived with manual override.

## AI panel (feature `email.ai_template_generation`)

- Prompt box with presets ("Welcome email", "Invitation", "Quota warning"), tone selector, locale, brand hints.
- Actions: Generate, Rewrite, Change tone, Improve clarity, Translate, Subject alternatives, Make responsive, Suggest variables, Explain, Validate variables ([AI templates](../04-email-management/ai-template-generation.md)).
- Shows remaining requests/tokens and reset date; at zero the AI buttons are disabled with an explanation and upgrade link — **the rest of the editor stays enabled**.
- Results land as a **new draft version** marked "AI-generated"; side-by-side diff against the previous version; Accept (keep as draft), Discard, Regenerate.
- Banner: "Review AI-generated content before publishing."

## Versioning UI

Version drawer: list with author, source (manual/AI/restore), note, date; diff viewer; Restore (creates new version); Set as default for category/locale; retention indicator (versions kept: n/max).

## Variables

Panel lists variables allowed for the template's category with type, description, sample value; inserting yields `{{ key }}`. Unknown variable highlighted as error; required missing flagged; "Preview with data" lets the admin edit sample values (never real user data).

## Validation before publish

Subject/preview-text present; text part present; all variables valid; links https; images from allowed sources with alt text; size limits; contrast/lint hints; placeholders like "TODO" flagged; send test recommended (non-blocking).

## Localization

Locale tabs; "Add locale" respects `max_locales_per_template`; AI translate pre-fills; fallback order displayed.

## Permissions and audit

`email:manage_templates` to edit; `email:publish_templates` (default admin) to publish; every publish/restore/bind audited.
