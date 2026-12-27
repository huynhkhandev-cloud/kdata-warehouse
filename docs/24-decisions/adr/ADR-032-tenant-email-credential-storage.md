# ADR-032: Tenant email credential storage

| Field | Value |
|---|---|
| ID | ADR-032 |
| Status | Proposed |
| Date | 2026-12-27 |
| Part of | [SaaS commercial and entitlement system](../../26-saas-commercial/README.md) |

## Context

Tenant provider credentials (API tokens, SMTP passwords) are high-value secrets that must never leak across tenants or into logs.

## Problem

Define storage, access, rotation and display rules that survive changes in key management.

## Options considered

(1) Plain DB columns (rejected). (2) Application-level encryption with one global key. (3) Envelope encryption with workspace-bound AAD behind a `SecretStore` interface; (4) External vault from day one (extra infrastructure).

## Decision

Option 3: DB ciphertext + master key from file/KMS, AAD = workspace/secret/version, versions for rotation and rollback, write-only API with masked metadata, redacting types in logs, interface allowing vault migration.

## Trade-offs

Master-key custody and Blood AES-GCM availability unresolved (S3); DB compromise plus key compromise exposes secrets.

## Security implications

Strongest available given constraints; canary-secret tests; decrypt access logging.

## Operational implications

Key rotation procedure; backup of master key separate from DB backups.

## Migration implications

Existing `secrets` module gains the AAD and versioning contract; no migration for greenfield.

## References

- [email security](../../26-saas-commercial/04-email-management/email-security-and-observability.md)

Evidence tags: [V] verified, [R] recommendation, [A] assumption, [U] unresolved ([legend](../../README.md)).
