import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { BreakdownChart } from '../charts/breakdown-chart.tsx'
import { LineageChart } from '../charts/lineage-chart.tsx'
import { SchemaChart } from '../charts/schema-chart.tsx'
import { DatasetTable } from '../components/dataset-table.tsx'
import { FiguresTable } from '../components/figures-table.tsx'
import { FlowStage } from '../components/flow-stage.tsx'
import { TeamCard } from '../components/team-card.tsx'
import { getWorkspace } from '../services/workspaces.service.ts'

export function OverviewPage() {
  const { workspaceId } = useWorkspace()
  const workspace = useQuery({
    queryKey: keys.workspace(workspaceId ?? ''),
    queryFn: () => getWorkspace(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })
  if (workspaceId === null) return null
  return (
    <>
      <FlowStage workspaceId={workspaceId} name={workspace.data?.name} />
      <LineageChart workspaceId={workspaceId} />
      <div className="chart-pair">
        <BreakdownChart workspaceId={workspaceId} />
        <SchemaChart workspaceId={workspaceId} />
      </div>
      <div className="cols">
        <FiguresTable workspaceId={workspaceId} />
        <TeamCard workspaceId={workspaceId} />
      </div>
      <DatasetTable workspaceId={workspaceId} />
    </>
  )
}
