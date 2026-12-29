# DAT-Specific Components (excluded from the target design)

These are tied to DAT's business, systems or Azure estate and must not appear in the platform.

| Category | Examples **[V]** | Reason excluded |
|---|---|---|
| Finance logic | `pbix_finance_transforms.py` (1,701 lines), `cashflow_transforms.py` (1,292), `pnl_pre_aggregation_v2.py`, `pnl_aop_sparse_transforms.py`, `utils/finance_journal.py`, config `productions/finances/*` (AR/AP reconciliation, journal LT, NKBH/NKMH) | Company-specific accounting and SAP rules |
| SAP-specific sources | Views `View_OJDT`, `View_JDT1`, `View_OCRD`, `View_OCRG`, `View_OSLP`, `vw_*_Aging_MonthEnd` | SAP B1 object model |
| HR logic | `utils/hr_workforce.py`, `config/hrm_*`, HR seed scripts | DAT HR processes |
| Marketing / CRM | `process_marketing_data.py`, `config/bu_energy`, CRM/DSS union configs, marketing cost forms | DAT campaigns and CRM |
| Technology / BU Energy | `config/technology_sql`, `pu0022_*` | DAT units |
| Supply chain / tender / AOP | `aop-tender`, `manual-aop`, `marketing-aop`, `supplier-brands`, `debt-call-plans` modules | DAT planning workflows |
| Internal endpoints and names | `api-dat.datgroup.com.vn`, `auth.datgroup.com.vn`, storage account fallback `datgroupdwstore`, `CDC_SOURCE_DATABASES` | Tenant-specific values must live in tenant config |
| Azure operations | Bicep, ADF triggers, Databricks bundle, Jenkins/Azure DevOps pipelines | See [azure-dependency-inventory](azure-dependency-inventory.md) |

Rule for contributors: anything that names a DAT business entity, DAT host, DAT table or DAT formula is excluded. Generic mechanics extracted from such code are re-expressed in the [connector framework](../05-data-platform/connector-framework.md) and [transformation engine](../05-data-platform/execution-and-transformation.md).

## Check on the new code

A search of `api/`, `app/` and `platform/` for the DAT hostnames, the storage-account fallback, SAP view names and `CDC_SOURCE_DATABASES` finds no match **[V]**. Re-run the search before each release; a match is a defect, not a configuration choice.
