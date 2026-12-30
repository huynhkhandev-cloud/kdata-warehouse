# Source Catalog and Quick Connect

Decision: [ADR-039](../24-decisions/adr/ADR-039-quick-connect-source-catalog.md). Contract: [connector-framework](connector-framework.md).

## Connectors, first wave

| Connector | Method | User picks | Strategy | Notes |
|---|---|---|---|---|
| PostgreSQL | form | schemas and tables | full, incremental(watermark) | SSL on by default, read-only role advised, SSRF deny-list |
| Google Sheets | oauth | file, tab, header row | full | Read-only Drive/Sheets scope; sheet edits detected by modified time |
| Firebase (Firestore, Auth export, Analytics via BigQuery) | service_account_upload or Google oauth | collections | full, window | Nested documents flattened to JSON columns plus typed top level |
| Google Ads | oauth | customer account, report preset | window (last N days, restated) | Developer token and app review required |
| Meta Ads | oauth | ad account, report preset | window | Long-lived token refresh; attribution windows restate recent days |
| TikTok Ads | oauth | advertiser, report preset | window | Token expiry handled by refresh |
| CSV / Excel | upload | sheet | full | Existing |
| HTTP JSON | form | endpoint, path | full | Existing; HTTPS only |

Ad platforms restate recent days, so they use `window` with a re-extract of the trailing window (default 30 days) rather than a watermark.

## Quick-connect flow

```text
Choose source → Connect (OAuth / upload / form) → Test → Pick objects → Preview rows → Name + schedule → Done
```

Every step has a plain-language error ("Google says you do not have access to this sheet. Ask the owner to share it with <account>"), mapped from the connector error classes (`auth`, `config`, `rate_limited`). The user never sees a raw key after it is sealed.

## Status model

`connected` → `needs_attention` (token expired or revoked) → `disabled`. A source in `needs_attention` pauses its pipelines and notifies the owner.

## Human OAuth app registration & review checklist

Real provider calls are behind interfaces (`oauth.OAuthProviderClient`, `FirestoreClient`, `AdPlatformClient`). Before enabling live connections, the platform owner must register one OAuth app per provider, configure env vars (`KDATA_OAUTH_GOOGLE_CLIENT_ID/_SECRET`, `KDATA_OAUTH_GOOGLE_ADS_CLIENT_ID/_SECRET`, `KDATA_OAUTH_META_ADS_CLIENT_ID/_SECRET`, `KDATA_OAUTH_TIKTOK_ADS_CLIENT_ID/_SECRET`), and submit least-privilege read-only scopes for review:

- **Google Sheets / Firebase (Google OAuth):** sensitive scopes `drive.readonly`, `spreadsheets.readonly`, `datastore`, `cloud-platform.read-only` (Google OAuth consent screen verification + demo video).
- **Google Ads:** Google Ads Developer Token + `adwords` scope verification.
- **Meta Ads:** Meta App Review for `ads_read` and `read_insights` (Business Verification required).
- **TikTok Ads:** TikTok for Business Marketing API app review for `ad.read` and `reporting.read`.

## Out of scope for v1

Customer-hosted agents for private networks, CDC for PostgreSQL, additional ad platforms (LinkedIn, Shopee, Zalo) added by catalog entry later.
