import { useQueries, useQuery } from '@tanstack/react-query'
import { keys } from '../../../lib/query/keys.ts'
import { getDashboard, listDashboards } from '../../dashboards/services/dashboards.service.ts'
import { getDataset, listDatasets } from '../../datasets/services/datasets.service.ts'
import { listMetrics } from '../../metrics/services/metrics.service.ts'

/** Datasets with their columns, metrics, and dashboards with the metrics they show. */
export function useWarehouseGraph(workspaceId: string) {
  const datasets = useQuery({
    queryKey: keys.datasets(workspaceId),
    queryFn: () => listDatasets(workspaceId),
  })
  const metrics = useQuery({
    queryKey: keys.metrics(workspaceId),
    queryFn: () => listMetrics(workspaceId),
  })
  const dashboards = useQuery({
    queryKey: keys.dashboards(workspaceId),
    queryFn: () => listDashboards(workspaceId),
  })
  const details = useQueries({
    queries: (datasets.data ?? []).map((d) => ({
      queryKey: keys.dataset(workspaceId, d.id),
      queryFn: () => getDataset(workspaceId, d.id),
    })),
  })
  const views = useQueries({
    queries: (dashboards.data ?? []).map((d) => ({
      queryKey: keys.dashboard(workspaceId, d.id),
      queryFn: () => getDashboard(workspaceId, d.id),
    })),
  })
  return {
    pending: datasets.isPending || metrics.isPending || dashboards.isPending,
    datasets: datasets.data ?? [],
    metrics: metrics.data ?? [],
    dashboards: dashboards.data ?? [],
    details: details.flatMap((q) => (q.data === undefined ? [] : [q.data])),
    views: views.flatMap((q) => (q.data === undefined ? [] : [q.data])),
  }
}
