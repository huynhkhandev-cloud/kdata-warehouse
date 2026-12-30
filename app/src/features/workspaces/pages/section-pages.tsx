import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { DashboardList } from '../../dashboards/components/dashboard-list.tsx'
import { DatasetList } from '../../datasets/components/dataset-list.tsx'
import { MetricList } from '../../metrics/components/metric-list.tsx'
import { MembersPanel } from '../components/members-panel.tsx'
import { UsagePanel } from '../components/usage-panel.tsx'

function withWorkspace(render: (id: string) => React.ReactNode) {
  return function Section() {
    const { workspaceId } = useWorkspace()
    return workspaceId === null ? null : <>{render(workspaceId)}</>
  }
}

export const DatasetsPage = withWorkspace((id) => <DatasetList workspaceId={id} />)
export const MetricsPage = withWorkspace((id) => <MetricList workspaceId={id} />)
export const DashboardsPage = withWorkspace((id) => <DashboardList workspaceId={id} />)
export const MembersPage = withWorkspace((id) => <MembersPanel workspaceId={id} />)
export const UsagePage = withWorkspace((id) => <UsagePanel workspaceId={id} />)
