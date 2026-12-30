import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { keys } from '../../../lib/query/keys.ts'
import { ChartCard } from '../charts/chart-card.tsx'
import { listMembers } from '../services/workspaces.service.ts'

/** Up to two initials from a display name, or the first characters of an email or id. */
function initials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  const letters =
    words.length > 1
      ? `${words[0]?.[0] ?? ''}${words[words.length - 1]?.[0] ?? ''}`
      : label.slice(0, 2)
  return letters.toUpperCase()
}

/** Members as a short roster: monogram, id and role pill, with an invite action. */
export function TeamCard({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const q = useQuery({
    queryKey: keys.members(workspaceId),
    queryFn: () => listMembers(workspaceId),
  })
  const members = q.data ?? []
  return (
    <ChartCard
      id="team-title"
      title={t('shell.team')}
      hint={t('shell.panel.teamHint')}
      tools={
        <Link to="/app/members" className="panel-link">
          {t('shell.seeAll')}
        </Link>
      }
    >
      <ul className="team-list">
        {members.slice(0, 5).map((m) => (
          <li key={m.user_id}>
            <span className="mono-av" aria-hidden>
              {initials(m.display_name || m.email || m.user_id)}
            </span>
            <span className="who" title={m.email || m.user_id}>
              <span className="who-name">{m.display_name || m.email || m.user_id}</span>
              {m.display_name !== '' && m.email !== '' ? (
                <span className="who-mail">{m.email}</span>
              ) : null}
            </span>
            <span className="role">{m.role}</span>
          </li>
        ))}
      </ul>
      <Link to="/app/members" className="pe-cta pe-cta-quiet">
        {t('shell.addMember')}
        <span aria-hidden>→</span>
      </Link>
    </ChartCard>
  )
}
