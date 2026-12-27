# Workspace Ownership Limits

## Rule

A user may **own** at most `user.workspaces.owned.max` workspaces. Default **3**. The rule counts *ownership*, not membership: being invited to or joining other workspaces never consumes the allowance.

## Configuration

| Layer | Source |
|---|---|
| Global default | `platform_setting['user.workspaces.owned.max'] = 3` (editable in `/platform`, audited) |
| Per-user override | `entitlement_override(scope=user, key='user.workspaces.owned.max', value=n, reason, expires_at)` — e.g. enterprise accounts |
| Effective value | override if active, else global default |

## What counts

| Workspace state | Counts toward limit? | Reason |
|---|---|---|
| `provisioning`, `active` | Yes | |
| `suspended` | Yes | Suspension is reversible; prevents evasion |
| `deleting` / soft-deleted within retention hold | **No**, but creation is rate-limited (e.g. 5 creations per user per 24 h and 10 per 30 days **[R]**) and deletion-recreation cycles are flagged | Lets a user replace a workspace without waiting for purge; limits abuse |
| `deleted` (purged) | No | |

This documents the "soft-deleted or suspended" policy requested; it is configurable (`ownership.count_states`) and any change is an audited platform setting.

## Transactional enforcement

```text
BEGIN;
  SELECT id FROM identity.user WHERE id = :owner FOR UPDATE;          -- serialize per user
  SELECT count(*) FROM tenancy.workspace
     WHERE owner_user_id = :owner AND state IN (counted states);
  IF count >= effective_limit THEN ROLLBACK -> 409 workspace_limit_reached;
  INSERT workspace ...;                                               -- continues provisioning
COMMIT;
```

- The row lock on the user serializes concurrent creation requests of the same user; two parallel requests at count=2 → one succeeds, one gets `409 workspace_limit_reached` (`{limit, owned}`).
- Defense in depth: a deferred constraint trigger re-checks count on insert/update of `owner_user_id` (blocks accidental bypass by a code path that skips the use case).
- Applies to **every** path that changes ownership: create, transfer, restore from soft-delete, invitation-acceptance-as-owner, platform-admin create-on-behalf.

## Ownership transfer

`TransferOwnership(workspace, to_user)`: locks both user rows in ascending id order (deadlock-free), verifies the recipient's count `< limit` (unless platform-admin override with reason), updates `owner_user_id`, demotes/promotes memberships, writes audit, emits `workspace.ownership_transferred`. Counts are derived from `workspace.owner_user_id`, so both users' counts update implicitly in the same transaction. The recipient must accept (pending transfer expires in 7 days).

## Owner offboarding

A workspace always has exactly one owner. If the owner's account is deleted, the workspace must be transferred first or enters `suspended` with owner-less admin recovery by platform support; never orphaned silently.

## Responses

`409 workspace_limit_reached` includes `limit`, `owned`, and guidance (delete/transfer a workspace or contact support). Not an entitlement/plan upsell by default, because the limit is user-level, not plan-level.
