import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { listMetrics } from '../services/metrics.service.ts'
import { MetricCard } from './metric-card.tsx'
import { MetricCreateForm } from './metric-create-form.tsx'

export function MetricList({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: keys.metrics(workspaceId),
    queryFn: () => listMetrics(workspaceId),
  })
  return (
    <div className="grid gap-6">
      <Panel title={t('workspaces.tabs.metrics')}>
        {q.isPending ? <LoadingLine /> : null}
        <ErrorBanner error={q.error} />
        {q.data?.length === 0 ? (
          <EmptyState title={t('metrics.emptyTitle')} detail={t('metrics.emptyDetail')} />
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {(q.data ?? []).map((m) => (
            <MetricCard key={m.id} workspaceId={workspaceId} metric={m} />
          ))}
        </div>
      </Panel>
      <MetricCreateForm workspaceId={workspaceId} />
    </div>
  )
}
