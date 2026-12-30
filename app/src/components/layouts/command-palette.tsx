import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useTheme } from '../../app/providers/theme-provider.tsx'
import { listDashboards } from '../../features/dashboards/services/dashboards.service.ts'
import { listDatasets } from '../../features/datasets/services/datasets.service.ts'
import { listMetrics } from '../../features/metrics/services/metrics.service.ts'
import { LANGUAGE_KEY } from '../../lib/i18n/index.ts'
import { keys } from '../../lib/query/keys.ts'

interface Command {
  readonly id: string
  readonly group: string
  readonly label: string
  readonly hint?: string
  readonly run: () => void
}

interface Page {
  readonly to: string
  readonly label: string
}

/** ⌘K palette: jump to a page, find a dataset, metric or dashboard by name, or switch language/theme. */
export function CommandPalette({
  workspaceId,
  pages,
  onClose,
}: {
  workspaceId: string
  pages: readonly Page[]
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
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

  useEffect(() => inputRef.current?.focus(), [])

  const all = useMemo<Command[]>(() => {
    const go = (to: string) => () => navigate(to)
    const nextLang = i18n.language === 'vi' ? 'en' : 'vi'
    const objects = (
      group: string,
      to: string,
      rows: readonly { id: string; name: string }[] | undefined,
    ): Command[] =>
      (rows ?? []).map((r) => ({
        id: `${to}:${r.id}`,
        group: t(group),
        label: r.name,
        run: go(to),
      }))
    return [
      ...pages.map((p) => ({
        id: p.to,
        group: t('shell.palette.pages'),
        label: p.label,
        run: go(p.to),
      })),
      ...objects('workspaces.tabs.datasets', '/app/datasets', datasets.data),
      ...objects('workspaces.tabs.metrics', '/app/metrics', metrics.data),
      ...objects('workspaces.tabs.dashboards', '/app/dashboards', dashboards.data),
      {
        id: 'act:theme',
        group: t('shell.palette.actions'),
        label: t('nav.theme'),
        hint: theme === 'dark' ? t('nav.light') : t('nav.dark'),
        run: toggle,
      },
      {
        id: 'act:lang',
        group: t('shell.palette.actions'),
        label: t('nav.language'),
        hint: nextLang.toUpperCase(),
        run: () => {
          window.localStorage.setItem(LANGUAGE_KEY, nextLang)
          void i18n.changeLanguage(nextLang)
        },
      },
    ]
  }, [pages, datasets.data, metrics.data, dashboards.data, theme, toggle, navigate, i18n, t])

  const needle = q.trim().toLowerCase()
  const shown = all.filter((c) => c.label.toLowerCase().includes(needle)).slice(0, 30)
  const pick = (c: Command | undefined) => {
    if (c === undefined) return
    c.run()
    onClose()
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (shown.length === 0 ? 0 : (i + step + shown.length) % shown.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(shown[active])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  let lastGroup = ''
  return (
    <div className="palette-wrap" onKeyDown={onKey}>
      <button
        type="button"
        className="palette-scrim"
        tabIndex={-1}
        aria-label={t('common.close')}
        onClick={onClose}
      />
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('shell.search')}>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setActive(0)
          }}
          placeholder={t('shell.palette.placeholder')}
          aria-label={t('shell.search')}
          role="combobox"
          aria-expanded
          aria-controls="palette-list"
        />
        <ul id="palette-list" role="listbox" className="palette-list">
          {shown.length === 0 ? (
            <li className="palette-empty">{t('shell.palette.empty')}</li>
          ) : null}
          {shown.map((c, i) => {
            const header = c.group !== lastGroup
            lastGroup = c.group
            return (
              <li key={c.id} role="presentation">
                {header ? <p className="pop-label">{c.group}</p> : null}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  className={`palette-item ${i === active ? 'palette-on' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onClick={() => pick(c)}
                >
                  <span className="truncate">{c.label}</span>
                  {c.hint ? <span className="pop-aside">{c.hint}</span> : null}
                </button>
              </li>
            )
          })}
        </ul>
        <footer className="palette-foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t('shell.palette.move')}
          </span>
          <span>
            <kbd>↵</kbd> {t('shell.palette.open')}
          </span>
          <span>
            <kbd>Esc</kbd> {t('shell.keys.close')}
          </span>
        </footer>
      </div>
    </div>
  )
}
