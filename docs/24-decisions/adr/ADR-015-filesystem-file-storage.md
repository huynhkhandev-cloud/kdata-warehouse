# ADR-015: Backend filesystem for uploads and exports (no object storage)

| Field | Value |
|---|---|
| ID | ADR-015 |
| Title | Backend filesystem for uploads and exports (no object storage) |
| Status | Proposed |
| Date | 2026-12-27 |
| Deciders | Architecture team (pending ratification by the product owner) |

## Context

The brief forbids cloud object storage. Files include uploads, exports, invoices and spools.

## Decision

Store files on a configured filesystem root with opaque ids, DB metadata as authority, streaming uploads with atomic rename, signed download tokens, quotas and expiry. Multi-node requires a shared POSIX volume and is validated before use.

## Alternatives considered

S3/GCS/MinIO (excluded); storing blobs in PostgreSQL (bloat, backup size); local disk per node without sharing (breaks HA).

## Advantages

Simple, no extra service, fast local IO.

## Disadvantages

Scaling and HA limits; backups must be coordinated.

## Impact

- **Operational:** Disk alerts, orphan scans, snapshots.
- **Security:** Path-safety rules, type sniffing, download isolation.
- **Scalability:** Single-node MVP; shared volume for scale-out **[U]**.

## Consequences

Large exports may need quotas and short retention.

## References

- [file storage](../../17-storage-and-messaging/file-storage.md)

Evidence tags: [V] verified in this session, [R] recommendation, [A] assumption, [U] unresolved (see the [documentation legend](../../README.md)).
