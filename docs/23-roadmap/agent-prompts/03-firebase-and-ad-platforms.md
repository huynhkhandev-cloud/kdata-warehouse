# Prompt 03 - Firebase and ad platform connectors (backend). Needs prompt 02.

Read `00-shared-context.md`, ADR-039, `source-catalog.md`.

Add connectors on the prompt-02 contract; each behind a provider interface with an in-memory fake:
1. Firebase: `service_account_upload` (validate the JSON shape, seal it, never echo it) and Google oauth variant. Firestore collection discovery and extraction (paged, ordered), flatten nested documents to typed top-level columns plus a JSON column, incremental by an updated-at field when the user picks one.
2. Google Ads, Meta Ads, TikTok Ads: oauth, account discovery, **report presets** (campaign, ad group, ad, daily spend/clicks/impressions/conversions) mapped to platform types, strategy `window` re-extracting the trailing N days (default 30, configurable) with upsert by natural key, per-provider rate limit and retry-after handling, token refresh via the oauth module.
3. Each connector: config schema, discovery, preview, extract, error classes with plain-language messages, report presets as data not code, docs row in `source-catalog.md`.
4. Tests with fakes: restated-window upsert yields no duplicates, rate limit retried, expired token -> `needs_attention`, secrets never leaked.

Real provider calls are NOT tested here. List the OAuth app registrations and review steps the owner must start (Google sensitive scopes, Meta, TikTok) in your report.
