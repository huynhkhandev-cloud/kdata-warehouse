# File Storage

Files are stored on the **backend's filesystem**; no cloud object storage service is used ([ADR-015](../24-decisions/adr/ADR-015-filesystem-file-storage.md)). Uses: user uploads (CSV/Excel/Parquet datasets, logos, avatars, email attachments), query/export results, invoice PDFs, dashboard images, temporary ingestion spools.

## Layout

```text
$KDATA_FILES_ROOT/                 # configured absolute path on a persistent volume
├── t/<tenant_id>/w/<workspace_id>/
│   ├── uploads/<yyyy>/<mm>/<file_id>        # opaque names, no user-supplied names on disk
│   ├── exports/<yyyy>/<mm>/<file_id>
│   ├── spool/<run_id>/...                   # ingestion intermediates (auto-clean)
│   └── assets/<file_id>
├── tenant-shared/<tenant_id>/invoices/...
└── tmp/                                      # same filesystem as root for atomic rename
```

Metadata lives in `files.file(id, tenant_id, workspace_id, purpose, original_name, mime, size, sha256, state, owner, created_at, expires_at, scan_status)`. The DB row is authoritative; disk paths are derived from ids.

## Security controls

| Threat | Control |
|---|---|
| Path traversal | Never build paths from user input; ids only; resolve and verify the final path stays under root |
| Content-type confusion / XSS | Sniff type server-side (magic bytes + extension allow-list); serve with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`; never serve uploads from the app origin as HTML (separate download path/domain recommended) |
| Oversize/DoS | Streaming upload with hard limits (per purpose, per plan), per-workspace quota, concurrent upload cap |
| Malware | Optional ClamAV-style scan hook before `state=ready` (**[U]**, off by default; required for public sharing features) |
| Cross-tenant read | Download endpoint authorizes via DB row (tenant, workspace, permission), not path; short-lived signed download tokens (HMAC with rotating key) for browser downloads |
| Data at rest | Volume-level encryption recommended; per-file encryption is not in scope **[A]**; sensitive exports may use workspace-key encryption later |
| Zip/CSV bombs | Decompression ratio and row/column caps during ingestion; CSV formula injection neutralized in exports (prefix `'` for cells starting `= + - @`) |
| Residue | Secure delete not guaranteed on SSD; retention and expiry enforced |

## Upload flow

`POST /v1/files` (multipart, streaming) → write to `tmp/` → compute sha256 and size while streaming → validate type → atomically `rename` into final path (same filesystem) → insert row `ready` → emit `file.uploaded`. Failures remove the temp file; a janitor removes `tmp/` older than 1 hour.

## Lifecycle

- `expires_at` by purpose (exports 7 d, spool 24 h, uploads per retention policy, invoices indefinite per accounting retention).
- Orphan scan compares disk with DB (both directions) weekly; reports to admin ([admin inventory](../15-platform-administration/admin-feature-inventory.md)).
- Tenant deletion purges its directory after the retention hold.

## Scaling and HA constraints (honest limits)

A local filesystem ties files to one node/volume. With multiple `http`/`worker` replicas the root must be a **shared POSIX volume** (e.g. NFS/EFS-like managed network filesystem, or a single host with replicas on the same machine). That is still a filesystem and not object storage, but it adds latency and locking caveats (atomic rename is expected to work; verify per technology). Single-node deployment is the MVP target; multi-node requires S-level validation and is tracked as **[U]**. Backups: snapshot the volume together with the DB backup time ([backup and recovery](../21-devops/deployment-and-operations.md#backup-and-recovery)).

## Metering

Bytes stored per workspace and upload/export counts feed [usage metering](../03-saas-foundation/usage-metering.md); quotas enforced pre-write by entitlements.
