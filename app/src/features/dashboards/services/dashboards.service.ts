import { apiFetch } from '../../../lib/api/client.ts'

export interface DashboardLine {
  readonly id: string
  readonly name: string
}
export interface DashboardView {
  readonly id: string
  readonly name: string
  readonly values: { metric_id: string; metric_name: string; value: string }[]
}

const base = (ws: string) => `/v1/workspaces/${ws}/dashboards`

export const listDashboards = (ws: string) =>
  apiFetch<{ dashboards: DashboardLine[] }>(base(ws)).then((r) => r.dashboards)
export const getDashboard = (ws: string, id: string) => apiFetch<DashboardView>(`${base(ws)}/${id}`)
export const createDashboard = (ws: string, name: string, metricIds: string[]) =>
  apiFetch<{ id: string }>(base(ws), { method: 'POST', json: { name, metric_ids: metricIds } })
export const deleteDashboard = (ws: string, id: string) =>
  apiFetch<void>(`${base(ws)}/${id}`, { method: 'DELETE' })
