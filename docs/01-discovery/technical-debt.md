# DAT Technical Debt and Hygiene Findings

Recorded so the new design avoids repeating them. Not a criticism of DAT's delivery constraints.

| # | Finding **[V]** | Risk | New-platform countermeasure |
|---|---|---|---|
| 1 | Setup guides contain example connection strings with password-shaped values and CLI commands that set secrets by value | Copy-paste of weak secrets; secrets in shell history | Secrets entered only through the secrets API/UI; docs never show values |
| 2 | CI uses long-lived service-principal secrets (`AZURE_CLIENT_SECRET`, SQL admin password) | Credential sprawl | No cloud credentials in CI; short-lived tokens only |
| 3 | Tenant-style values hardcoded in code (default storage account `datgroupdwstore`, allowed CDC database list) | Not reusable; silent wrong default | All such values are tenant/connection configuration with no default |
| 4 | Business logic embedded in 1,000–2,000-line Python files (`dat_api_to_bronze.py` 2,264, `pbix_finance_transforms.py` 1,701) | Hard to test and review | Transformation contract with declarative options; small modules ([22-development-standards](../22-development-standards/folder-organization-and-ownership.md)) |
| 5 | Pipeline behaviour controlled by large parameter bags (24+ parameters on `Bronze_to_Silver_Pipeline`) | Error-prone, opaque | Typed, versioned pipeline and task definitions with validation |
| 6 | Watermarks chosen by column name; the study showed several were wrong | Silent data loss on incremental loads | Watermark proposal requires change-coverage evidence |
| 7 | Orchestration state spread across ADF, Databricks and the API | Hard recovery (hence `SubmissionUnknown` machinery) | One state store, one executor model |
| 8 | Generated artifacts and caches in the repo tree (`dist`, `node_modules`, `__pycache__`, large export files, session transcript of 165 MB at repo root) | Noise, accidental data exposure | Repository hygiene rules, ignore lists, no data files in git |
| 9 | Config seeded by about 60 ad-hoc `seed:*` scripts | Drift between environments | Configuration as versioned definitions through the API |
| 10 | Power BI as the BI front end, with a custom PBIR generator | Tool lock-in; large generator surface | Native canvas and dashboard schema |
| 11 | Mixed Vietnamese/English operational documents | Onboarding friction | `/docs` is English; UI is localizable |
