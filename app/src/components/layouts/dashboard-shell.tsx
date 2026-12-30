import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ComponentProps } from 'react'
import type UseAnimations from 'react-useanimations'
import { useTranslation } from 'react-i18next'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import barChart from 'react-useanimations/lib/barChart'
import cpu from 'react-useanimations/lib/cpu'
import database from 'react-useanimations/lib/database'
import gitMerge from 'react-useanimations/lib/gitMerge'
import home from 'react-useanimations/lib/home'
import layers from 'react-useanimations/lib/layers'
import layout from 'react-useanimations/lib/layout'
import menu from 'react-useanimations/lib/menu'
import sidebar from 'react-useanimations/lib/sidebar'
import pieChart from 'react-useanimations/lib/pieChart'
import searchToX from 'react-useanimations/lib/searchToX'
import users from 'react-useanimations/lib/users'
import { useWorkspace } from '../../app/providers/workspace-provider.tsx'
import { WorkspaceDialog } from '../../features/workspaces/components/workspace-dialog.tsx'
import { getWorkspace } from '../../features/workspaces/services/workspaces.service.ts'
import { keys } from '../../lib/query/keys.ts'
import { BrandMark } from '../ui/brand-mark.tsx'
import { Icon } from '../ui/icon.tsx'
import { AvatarMenu } from './avatar-menu.tsx'
import { CommandPalette } from './command-palette.tsx'
import { LanguageSwitch, ThemeToggle } from './header-tools.tsx'
import { IS_MAC, MOD } from './platform.ts'
import { RailNav } from './rail-nav.tsx'
import { WorkspacePlate } from './workspace-plate.tsx'

type Animation = ComponentProps<typeof UseAnimations>['animation']

interface NavItem {
  readonly to: string
  readonly end: boolean
  readonly icon: Animation
  readonly label: string
}

const GROUPS: readonly { readonly label: string; readonly items: readonly NavItem[] }[] = [
  {
    label: 'shell.groupData',
    items: [
      { to: '/app', end: true, icon: home, label: 'shell.overview' },
      { to: '/app/sources', end: false, icon: layers, label: 'sources.nav' },
      { to: '/app/pipelines', end: false, icon: gitMerge, label: 'pipelines.nav' },
      { to: '/app/datasets', end: false, icon: database, label: 'workspaces.tabs.datasets' },
      { to: '/app/metrics', end: false, icon: barChart, label: 'workspaces.tabs.metrics' },
      { to: '/app/dashboards', end: false, icon: layout, label: 'workspaces.tabs.dashboards' },
    ],
  },
  {
    label: 'shell.groupAdmin',
    items: [
      { to: '/app/members', end: false, icon: users, label: 'workspaces.tabs.members' },
      { to: '/app/agent-access', end: false, icon: cpu, label: 'agentAccess.nav' },
      { to: '/app/usage', end: false, icon: pieChart, label: 'workspaces.tabs.usage' },
    ],
  },
]

const RAIL_KEY = 'kdata.rail.collapsed'

const SHORTCUT =
  typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform) ? '⇧⌘S' : 'Ctrl+Shift+S'

const ALL_ITEMS = GROUPS.flatMap((g) => g.items)

/** Signed-in frame at /app: ruled rail, breadcrumb top bar with search, and the active section. */
export function DashboardShell() {
  const { t } = useTranslation()
  const { workspaceId } = useWorkspace()
  const { pathname } = useLocation()
  const [switching, setSwitching] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(RAIL_KEY) === 'true')
  const [drawer, setDrawer] = useState(false)
  const [palette, setPalette] = useState(false)
  const workspace = useQuery({
    queryKey: keys.workspace(workspaceId ?? ''),
    queryFn: () => getWorkspace(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing =
        el !== null &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
      const mod = e.metaKey || e.ctrlKey
      if (e.altKey) return
      if (e.key.toLowerCase() === 'k' && mod) {
        e.preventDefault()
        setPalette((v) => !v)
      } else if (e.key === '/' && !typing && !mod) {
        e.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setDrawer(false)
  }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.code !== 'KeyS') return
      e.preventDefault()
      setCollapsed((v) => {
        localStorage.setItem(RAIL_KEY, String(!v))
        return !v
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!drawer) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawer])

  const toggleRail = () => {
    localStorage.setItem(RAIL_KEY, String(!collapsed))
    setCollapsed(!collapsed)
  }

  if (workspaceId === null) return <Navigate to="/workspaces" replace />

  const wsName = workspace.data?.name ?? t('shell.workspace')
  const current = ALL_ITEMS.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))

  return (
    <div className="app" data-collapsed={collapsed} data-drawer={drawer}>
      <button
        type="button"
        className="scrim"
        tabIndex={-1}
        aria-label={t('common.close')}
        onClick={() => setDrawer(false)}
      />
      <aside className="rail" aria-label="Main">
        <div className="rail-head">
          <NavLink to="/" className="wordmark">
            <BrandMark size={40} />
            <span className="side-text">
              KData
              <small>by Kworks</small>
            </span>
          </NavLink>
          <button
            type="button"
            className="rail-logo"
            onClick={toggleRail}
            aria-label={t('shell.expand')}
            data-tip={t('shell.expand')}
            data-key={SHORTCUT}
          >
            <BrandMark size={44} />
            <Icon animation={sidebar} size={22} />
          </button>
          <button
            type="button"
            className="rail-toggle"
            onClick={toggleRail}
            aria-label={t(collapsed ? 'shell.expand' : 'shell.collapse')}
            aria-expanded={!collapsed}
            title={t(collapsed ? 'shell.expand' : 'shell.collapse')}
          >
            <Icon animation={sidebar} size={20} />
          </button>
        </div>
        <WorkspacePlate
          name={wsName}
          role={workspace.data?.role}
          onCreate={() => setSwitching(true)}
        />
        <RailNav workspaceId={workspaceId} />
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button
            type="button"
            className="menu-btn"
            onClick={() => setDrawer(true)}
            aria-label={t('shell.menu')}
            aria-expanded={drawer}
          >
            <Icon animation={menu} size={22} />
          </button>
          <div className="head-title">
            <span className="caps">{wsName}</span>
            <strong>{current === undefined ? '' : t(current.label)}</strong>
          </div>
          <button
            type="button"
            className="search"
            onClick={() => setPalette(true)}
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+K Meta+K /"
          >
            <Icon animation={searchToX} size={20} />
            <span className="search-text">{t('shell.search')}</span>
            <kbd aria-hidden>{IS_MAC ? '⌘K' : `${MOD} K`}</kbd>
          </button>
          <div className="head-tools">
            <LanguageSwitch />
            <ThemeToggle />
            <AvatarMenu />
          </div>
        </header>
        <main className="page">
          <Outlet />
        </main>
      </div>
      {palette && workspaceId !== null ? (
        <CommandPalette
          workspaceId={workspaceId}
          pages={ALL_ITEMS.map((i) => ({ to: i.to, label: t(i.label) }))}
          onClose={() => setPalette(false)}
        />
      ) : null}
      {switching ? <WorkspaceDialog onClose={() => setSwitching(false)} /> : null}
    </div>
  )
}
