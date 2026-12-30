import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { getUsage } from '../services/workspaces.service.ts'

/** Shows the usage response as returned; its shape is not fixed in the UI yet. */
export function UsagePanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const q = useQuery({ queryKey: keys.usage(workspaceId), queryFn: () => getUsage(workspaceId) })
  return (
    <Panel title={t('usage.title')}>
      {q.isPending ? <LoadingLine /> : null}
      <ErrorBanner error={q.error} />
      {q.data === undefined ? null : (
        <pre className="d-row m-0 overflow-x-auto p-3 text-[11px]">
          {JSON.stringify(q.data, null, 2)}
        </pre>
      )}
    </Panel>
  )
}
