import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import type UseAnimations from 'react-useanimations'
import cpu from 'react-useanimations/lib/cpu'
import gitMerge from 'react-useanimations/lib/gitMerge'
import home from 'react-useanimations/lib/home'
import layers from 'react-useanimations/lib/layers'
import pieChart from 'react-useanimations/lib/pieChart'
import users from 'react-useanimations/lib/users'
import { useWorkspaceCounts } from '../../features/workspaces/hooks/use-workspace-counts.ts'
import { Icon } from '../ui/icon.tsx'

type Animation = ComponentProps<typeof UseAnimations>['animation']

const RING = 2 * Math.PI * 17

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `nav-item ${isActive ? 'nav-item-on' : ''}`

function Tile({ animation }: { animation: Animation }) {
  return (
    <span className="tile">
      <Icon animation={animation} size={20} />
    </span>
  )
}

/** Progress ring over the four onboarding steps, derived from real counts. */
function JourneyRing({ done }: { done: number }) {
  const { t } = useTranslation()
  return (
    <NavLink to="/app" end className="ring-card">
      <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden>
        <circle cx="23" cy="23" r="17" className="ring-track" />
        <circle
          cx="23"
          cy="23"
          r="17"
          className="ring-fill"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - done / 4)}
        />
      </svg>
      <span className="side-text min-w-0">
        <strong className="block text-sm">{t('shell.journey')}</strong>
        <span className="caps">{t('shell.stepsDone', { done, total: 4 })}</span>
      </span>
    </NavLink>
  )
}

/** Rail navigation: overview, the data pipeline (dataset → metric → dashboard), admin items, journey ring. */
export function RailNav({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const c = useWorkspaceCounts(workspaceId)
  const flow = [
    { to: '/app/datasets', label: 'workspaces.tabs.datasets', n: c.datasets },
    { to: '/app/metrics', label: 'workspaces.tabs.metrics', n: c.metrics },
    { to: '/app/dashboards', label: 'workspaces.tabs.dashboards', n: c.dashboards },
  ]
  const done = [c.datasets, c.metrics, c.dashboards].filter((n) => (n ?? 0) > 0).length
  const journey = done + ((c.members ?? 0) > 1 ? 1 : 0)
  return (
    <nav className="rail-nav">
      <NavLink to="/app" end className={linkClass} title={t('shell.overview')}>
        <Tile animation={home} />
        <span className="grow side-text">{t('shell.overview')}</span>
      </NavLink>
      <NavLink to="/app/sources" className={linkClass} title={t('sources.nav')}>
        <Tile animation={layers} />
        <span className="grow side-text">{t('sources.nav')}</span>
      </NavLink>
      <NavLink to="/app/pipelines" className={linkClass} title={t('pipelines.nav')}>
        <Tile animation={gitMerge} />
        <span className="grow side-text">{t('pipelines.nav')}</span>
      </NavLink>

      <p className="nav-group side-text">{t('shell.flow')}</p>
      <div className="flow">
        {flow.map((n) => (
          <NavLink key={n.to} to={n.to} className={linkClass} title={t(n.label)}>
            <span className={`node ${(n.n ?? 0) > 0 ? 'node-on' : ''}`} aria-hidden />
            <span className="grow side-text">{t(n.label)}</span>
            <span className="num side-text">{n.n ?? '–'}</span>
          </NavLink>
        ))}
      </div>

      <p className="nav-group side-text">{t('shell.groupAdmin')}</p>
      <NavLink to="/app/members" className={linkClass} title={t('workspaces.tabs.members')}>
        <Tile animation={users} />
        <span className="grow side-text">{t('workspaces.tabs.members')}</span>
        <span className="num side-text">{c.members ?? '–'}</span>
      </NavLink>
      <NavLink to="/app/agent-access" className={linkClass} title={t('agentAccess.nav')}>
        <Tile animation={cpu} />
        <span className="grow side-text">{t('agentAccess.nav')}</span>
      </NavLink>
      <NavLink to="/app/usage" className={linkClass} title={t('workspaces.tabs.usage')}>
        <Tile animation={pieChart} />
        <span className="grow side-text">{t('workspaces.tabs.usage')}</span>
      </NavLink>

      <JourneyRing done={journey} />
    </nav>
  )
}
