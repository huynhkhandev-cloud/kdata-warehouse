# Configuration and Commands

> Status: **read from the code on `develop`** (`cmd/kdata/bootstrap/runtime_config.blood`, `main.blood`, `payment_webhook.blood`, `testing_support/test_database.blood`). Setup steps for a developer machine: [development guide](../development.md).

## Environment variables

| Variable | Used by | Required | Default | Meaning |
|---|---|---|---|---|
| `KDATA_DATABASE_URL` | all commands | yes | none | PostgreSQL connection URL; a missing value stops the process with a clear message |
| `KDATA_HTTP_PORT` | `serve` | no | `8080` | 1–65535; any other value is rejected |
| `KDATA_MASTER_KEY` | `serve`, `work`, `work-once` | for `serve` | none | 32-byte key as 64 hex characters; seals stored credentials (data source secrets, email provider tokens). `serve` refuses to start without a valid key |
| `KDATA_PAYMENT_WEBHOOK_SECRET` | `serve` | for payments | empty | HMAC secret that verifies `POST /v1/webhooks/payments` |
| `KDATA_AI_API_KEY` | `work`, `work-once` | for AI drafts | empty | provider key used by the AI draft job; without it drafts fail with `NotConfigured` |
| `KDATA_AI_MODEL` | `work`, `work-once` | no | `claude-sonnet-5-6` | model used for AI drafts |
| `KDATA_WORKER_INTERVAL_SECS` | `work` | no | `5` | pause between worker rounds; values below 1 act as 1 |
| `KDATA_WORKER_MAX_ROUNDS` | `work` | no | `0` | `0` runs until stopped; a positive number bounds the loop (used by tests) |
| `KDATA_TEST_DATABASE_URL` | `blood test` | for persistence tests | none | database the integration tests migrate and truncate; never point it at real data |

Secrets (`KDATA_MASTER_KEY`, `KDATA_PAYMENT_WEBHOOK_SECRET`, `KDATA_AI_API_KEY`, database passwords) come from the environment or a secret manager and are never committed.

## Commands

`kdata <command>`:

| Command | What it does |
|---|---|
| `migrate` | applies pending migrations from every module in order |
| `serve` | runs the HTTP API on `KDATA_HTTP_PORT` |
| `work-once` | one background pass, then exits |
| `work` | repeats the background pass every `KDATA_WORKER_INTERVAL_SECS`; a failed round is logged and retried |
| `grant-operator <user_id>` | makes a user a platform operator (`platform_admin.operators`) |

Any other input prints the usage line.

## What one worker pass does

In this order: start due scheduled pipeline runs, process pipeline jobs, process email jobs, process import jobs, downgrade expired subscriptions, purge old login failures, purge workspaces soft-deleted longer than the 30-day retention window, process AI draft jobs. It prints one summary line with the counts. Design: [background processing](background-processing.md).

## Startup order for a new environment

1. Provide `KDATA_DATABASE_URL`, then run `kdata migrate`.
2. Provide `KDATA_MASTER_KEY` (and the payment secret if payments are on), then run `kdata serve`.
3. Run `kdata work` as a second process so imports, emails, schedules and AI drafts progress.
4. Grant the first operator with `kdata grant-operator <user_id>`.

Deployment and operations: [deployment-and-operations](../21-devops/deployment-and-operations.md).
