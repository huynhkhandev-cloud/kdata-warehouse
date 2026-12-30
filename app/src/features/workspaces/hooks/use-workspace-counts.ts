import { useQuery } from '@tanstack/react-query'
import { keys } from '../../../lib/query/keys.ts'
import { listDashboards } from '../../dashboards/services/dashboards.service.ts'
import { listDatasets } from '../../datasets/services/datasets.service.ts'
import { listMetrics } from '../../metrics/services/metrics.service.ts'
import { listMembers } from '../services/workspaces.service.ts'

export interface WorkspaceCounts {
  readonly datasets: number | undefined
  readonly metrics: number | undefined
  readonly dashboards: number | undefined
  readonly members: number | undefined
}

/** Object counts of one workspace; undefined while a list is still loading. */
export function useWorkspaceCounts(workspaceId: string): WorkspaceCounts {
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
  const members = useQuery({
    queryKey: keys.members(workspaceId),
    queryFn: () => listMembers(workspaceId),
  })
  return {
    datasets: datasets.data?.length,
    metrics: metrics.data?.length,
    dashboards: dashboards.data?.length,
    members: members.data?.length,
  }
}
