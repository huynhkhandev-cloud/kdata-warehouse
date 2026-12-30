# ADR-039: Quick-connect source catalog for non-technical users

| Field | Value |
|---|---|
| ID | ADR-039 |
| Title | Quick-connect source catalog (PostgreSQL, Google Sheets, Firebase, ad platforms) |
| Status | Proposed |
| Date | 2026-12-30 |
| Deciders | Product owner, architecture team |

## Context

Today a source is `kind + endpoint + secret` (`postgres`, `csv`, `http_json`). That suits a technician and nobody else. The goal is that an end user, not only an engineer, connects a source without pasting keys or knowing hostnames.

## Decision

1. Add a **source catalog**: each connector declares a *connection method* instead of raw fields.
   | Method | Used by | What the user does |
   |---|---|---|
   | `oauth` | Google Sheets, Google Ads, GA4, Meta Ads, TikTok Ads, Firebase (Google sign-in) | Click "Connect", approve in the provider's consent screen, pick an account or file from a list |
   | `service_account_upload` | Firebase / Firestore, BigQuery export | Drop one JSON file; the platform reads it, seals it, never shows it again |
   | `form` | PostgreSQL, MySQL | Host, port, database, user, password in a guided form with **Test connection**, optional connection-string paste, SSL default on |
   | `upload` | CSV, Excel | Drag a file |
2. After connecting, the user **picks objects from a discovered list** (sheets/tabs, tables, Firestore collections, ad accounts and report presets) and sees a row preview. No manual schema typing.
3. Ad platforms ship **report presets** (campaign, ad group, ad, daily spend, clicks, conversions) mapped to platform types, so the user selects "Campaign performance, last 90 days" rather than API fields.
4. Credentials: OAuth refresh tokens and uploaded keys are sealed with the existing workspace-scoped sealing (`kernel.seal_secret`) and refreshed by the platform. A token failure moves the source to `needs_attention` and notifies the owner; it never silently stops.
5. The catalog follows the connector contract in [connector-framework](../../05-data-platform/connector-framework.md). The `SourceKind` enum grows by catalog entry; `register_data_source` accepts a connector id and a validated config, not a free endpoint.
6. OAuth apps are registered by the platform (one app per provider). Providers that require app review (Google sensitive scopes, Meta, TikTok) are a **schedule risk**: request least-privilege read-only scopes and start review early.
7. Extraction lands in the workspace's `bronzes` layer ([ADR-040](ADR-040-warehouse-schema-layout.md)).

## Alternatives considered

Keep raw key entry (rejected: defeats the goal); embed a third-party connector service such as Airbyte or Fivetran (extra runtime and cost per tenant, loses the SSRF and sealing controls; kept as a reference for connector coverage only).

## Disadvantages

OAuth app review lead time; per-provider rate limits and API changes become our maintenance; Google Sheets and ad APIs are quota-bound, so extraction needs per-source throttling.
