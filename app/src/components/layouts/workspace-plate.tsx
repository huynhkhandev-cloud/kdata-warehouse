import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import chevronDown from 'react-useanimations/lib/chevronDown'
import folderPlus from 'react-useanimations/lib/folderPlus'
import { useWorkspace } from '../../app/providers/workspace-provider.tsx'
import { listWorkspaces } from '../../features/workspaces/services/workspaces.service.ts'
import { keys } from '../../lib/query/keys.ts'
import { Icon } from '../ui/icon.tsx'
import { useDismiss } from './use-dismiss.ts'

const HUES = ['#e8743b', '#2f9e6a', '#4a7bd8', '#a85bc9'] as const

/** Identity plate of the active workspace; opens the list of workspaces to switch between. */
export function WorkspacePlate({
  name,
  role,
  onCreate,
}: {
  name: string
  role: string | undefined
  onCreate: () => void
}) {
  const { t } = useTranslation()
  const { workspaceId, select } = useWorkspace()
  const navigate = useNavigate()
  const { open, setOpen, ref } = useDismiss<HTMLDivElement>()
  const list = useQuery({ queryKey: keys.workspaces, queryFn: listWorkspaces })
  return (
    <div className="plate-wrap" ref={ref}>
      <button
        type="button"
        className="plate"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="plate-mono" aria-hidden>
          {name.slice(0, 1).toUpperCase()}
        </span>
        <span className="side-text min-w-0 flex-1 text-left">
          <span className="caps block">{role ?? t('shell.workspace')}</span>
          <span className="plate-name">{name}</span>
        </span>
        <span className={`side-text chev ${open ? 'chev-open' : ''}`} aria-hidden>
          <Icon animation={chevronDown} size={18} />
        </span>
      </button>
      {open ? (
        <div className="pop pop-left" role="listbox" aria-label={t('shell.groupSpaces')}>
          <p className="pop-label">{t('shell.groupSpaces')}</p>
          {(list.data ?? []).map((w, i) => (
            <button
              key={w.id}
              type="button"
              role="option"
              aria-selected={w.id === workspaceId}
              className={`pop-item ${w.id === workspaceId ? 'pop-item-on' : ''}`}
              onClick={() => {
                select(w.id)
                setOpen(false)
                navigate('/app')
              }}
            >
              <span className="pop-dot" style={{ background: HUES[i % HUES.length] }} aria-hidden />
              <span className="truncate">{w.name}</span>
            </button>
          ))}
          <button
            type="button"
            className="pop-item pop-add"
            onClick={() => {
              setOpen(false)
              onCreate()
            }}
          >
            <Icon animation={folderPlus} size={18} />
            {t('shell.newSpace')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
