import { apiFetch } from '../../../lib/api/client.ts'

export interface DatasetSummary {
  readonly id: string
  readonly name: string
  readonly description: string
}
export interface ColumnLine {
  readonly name: string
  readonly type_name: string
  readonly sensitive: boolean
}
export interface DatasetDetail extends DatasetSummary {
  readonly columns: ColumnLine[]
}
export interface RowsPage {
  readonly rows: { cells: string[] }[]
  readonly total: number
}

const base = (ws: string) => `/v1/workspaces/${ws}/datasets`

export const listDatasets = (ws: string) =>
  apiFetch<{ datasets: DatasetSummary[] }>(base(ws)).then((r) => r.datasets)
export const getDataset = (ws: string, id: string) => apiFetch<DatasetDetail>(`${base(ws)}/${id}`)
export const createDataset = (
  ws: string,
  body: { name: string; description: string; columns: ColumnLine[] },
) => apiFetch<{ id: string }>(base(ws), { method: 'POST', json: body })
export const deleteDataset = (ws: string, id: string) =>
  apiFetch<void>(`${base(ws)}/${id}`, { method: 'DELETE' })
export const readRows = (ws: string, id: string, limit: number, offset: number) =>
  apiFetch<RowsPage>(`${base(ws)}/${id}/rows?limit=${limit}&offset=${offset}`)
export const appendRow = (ws: string, id: string, cells: string[]) =>
  apiFetch<unknown>(`${base(ws)}/${id}/rows`, { method: 'POST', json: { rows: [{ cells }] } })
export const loadCsv = (ws: string, id: string, text: string) =>
  apiFetch<unknown>(`${base(ws)}/${id}/csv`, { method: 'POST', text })

export interface WarehouseTable {
  readonly layer: 'bronze' | 'silver' | 'gold'
  readonly table_name: string
  readonly display_name: string
  readonly origin_kind: string
  readonly kind: string
  readonly origin_id: string
  readonly columns_json: string
  readonly row_count: number
}
export const listWarehouseTables = (ws: string) =>
  apiFetch<{ tables: WarehouseTable[] }>(`/v1/workspaces/${ws}/warehouse-tables`).then(
    (r) => r.tables,
  )
