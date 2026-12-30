import { apiFetch } from '../../../lib/api/client.ts'

export interface MetricSummary {
  readonly id: string
  readonly name: string
  readonly dataset_id: string
  readonly aggregation: string
}
export interface MetricInput {
  name: string
  dataset_id: string
  aggregation: string
  column: string
  filter_column: string
  filter_value: string
}

const base = (ws: string) => `/v1/workspaces/${ws}/metrics`

export const listMetrics = (ws: string) =>
  apiFetch<{ metrics: MetricSummary[] }>(base(ws)).then((r) => r.metrics)
export const defineMetric = (ws: string, body: MetricInput) =>
  apiFetch<{ id: string }>(base(ws), { method: 'POST', json: body })
export const deleteMetric = (ws: string, id: string) =>
  apiFetch<void>(`${base(ws)}/${id}`, { method: 'DELETE' })
export const metricValue = (ws: string, id: string) =>
  apiFetch<{ value: string }>(`${base(ws)}/${id}/value`).then((r) => r.value)
export const metricBreakdown = (ws: string, id: string, column: string) =>
  apiFetch<{ groups: { group: string; value: string }[] }>(
    `${base(ws)}/${id}/by/${encodeURIComponent(column)}`,
  ).then((r) => r.groups)
