import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { listMembers } from '../services/workspaces.service.ts'

export function MembersPanel({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: keys.members(workspaceId),
    queryFn: () => listMembers(workspaceId),
  })
  return (
    <Panel title={t('workspaces.tabs.members')}>
      {q.isPending ? <LoadingLine /> : null}
      <ErrorBanner error={q.error} />
      {q.data?.length === 0 ? <EmptyState title={t('members.emptyTitle')} detail="" /> : null}
      <ul className="m-0 grid list-none gap-2 p-0">
        {(q.data ?? []).map((m) => (
          <li key={m.user_id} className="d-row flex justify-between px-4 py-2 text-xs">
            <span className="min-w-0" title={m.user_id}>
              <span className="block truncate font-semibold">{m.display_name || m.user_id}</span>
              {m.email === '' ? null : <span className="d-muted block truncate">{m.email}</span>}
            </span>
            <span className="d-accent font-semibold">{m.role}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
