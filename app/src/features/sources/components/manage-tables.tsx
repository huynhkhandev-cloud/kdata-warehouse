import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../styles/wizard.css'
import { runTableTasks, tableLabel, wholeTable, type TableTask } from '../lib/sync-tables.ts'
import {
  confirmObject,
  discoverSource,
  listObjectMappings,
  removeObject,
} from '../services/sources.service.ts'
import type { CatalogSource, DiscoveredObject, SavedObject } from '../types/source.types.ts'
import { TablePicker, type TableChoice } from './table-picker.tsx'
import { WizardFrame } from './wizard/wizard-frame.tsx'

interface ManageTablesProps {
  readonly workspaceId: string
  readonly source: CatalogSource
  readonly onClose: () => void
  readonly onChanged: () => void
}

/** Add or remove the tables of a source that is already connected. */
export function ManageTables({ workspaceId, source, onClose, onChanged }: ManageTablesProps) {
  const { t, i18n } = useTranslation()
  const [found, setFound] = useState<readonly DiscoveredObject[]>([])
  const [saved, setSaved] = useState<readonly SavedObject[]>([])
  const [picked, setPicked] = useState<readonly string[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // What is already in the warehouse stays editable even if the source cannot be reached.
  const fetchTables = useCallback(
    () =>
      Promise.allSettled([
        listObjectMappings(workspaceId, source.id),
        discoverSource(workspaceId, source.id),
      ]),
    [workspaceId, source.id],
  )

  const show = useCallback(
    ([mine, theirs]: Awaited<ReturnType<typeof fetchTables>>) => {
      if (mine.status === 'fulfilled') {
        setSaved(mine.value)
        setPicked(mine.value.map((o) => o.object_id))
      }
      if (theirs.status === 'fulfilled') setFound(theirs.value)
      if (mine.status === 'rejected' || theirs.status === 'rejected') {
        setError(t('sources.wizard.manage.loadFailed'))
      }
      setBusy(false)
    },
    [t],
  )

  const load = () => fetchTables().then(show)

  useEffect(() => {
    void fetchTables().then(show)
  }, [fetchTables, show])

  const handleReload = () => {
    setBusy(true)
    setError(null)
    setNotice(null)
    void load()
  }

  const fmt = new Intl.NumberFormat(i18n.language)
  const mine = new Map(saved.map((o) => [o.object_id, o]))
  const reachable = new Set(found.map((o) => o.id))
  const chosen = new Set(picked)

  const describe = (id: string, columns: number): Pick<TableChoice, 'note' | 'tone'> => {
    const have = mine.get(id)
    if (!have) {
      return { note: columns > 0 ? t('sources.wizard.columnCount', { n: columns }) : '' }
    }
    if (!chosen.has(id)) return { note: t('sources.wizard.manage.willRemove'), tone: 'bad' }
    if (have.status !== 'ready') return { note: t('sources.wizard.load.failed'), tone: 'bad' }
    if (found.length > 0 && !reachable.has(id)) {
      return { note: t('sources.wizard.manage.missing'), tone: 'bad' }
    }
    return {
      note: t('sources.wizard.manage.have', { rows: fmt.format(have.rows_loaded) }),
      tone: 'good',
    }
  }

  const choices: readonly TableChoice[] = [
    ...saved
      .filter((o) => !reachable.has(o.object_id))
      .map((o) => ({ id: o.object_id, label: o.display_name, ...describe(o.object_id, 0) })),
    ...found.map((o) => ({ id: o.id, label: tableLabel(o), ...describe(o.id, o.columns.length) })),
  ]

  const removals = saved.filter((o) => !chosen.has(o.object_id))
  // New tables are taken whole; ones that failed before are loaded again with the columns they had.
  const tasks: readonly TableTask[] = [
    ...found
      .filter((o) => chosen.has(o.id) && !mine.has(o.id))
      .map((o) => wholeTable(workspaceId, source.id, o)),
    ...saved
      .filter((o) => chosen.has(o.object_id) && o.status !== 'ready')
      .map((o) => ({
        id: o.object_id,
        name: o.display_name,
        run: () => confirmObject(workspaceId, source.id, o.object_id),
      })),
  ]
  const changes = tasks.length + removals.length

  const handleSave = async () => {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      for (const gone of removals) {
        await removeObject(workspaceId, source.id, gone.object_id)
      }
      const outcomes = await runTableTasks(tasks, (done, name) =>
        setNotice(t('sources.wizard.load.progress', { done, total: tasks.length, name })),
      )
      const failed = outcomes.filter((o) => o.result === null).map((o) => o.name)
      await load()
      if (failed.length > 0) {
        setNotice(null)
        setError(t('sources.wizard.load.someFailed', { names: failed.join(', ') }))
      } else {
        setNotice(t('sources.wizard.manage.saved'))
      }
    } catch {
      await load()
      setNotice(null)
      setError(t('sources.wizard.manage.saveFailed'))
    } finally {
      onChanged()
      setBusy(false)
    }
  }

  return (
    <WizardFrame
      steps={[]}
      step="manage"
      title={t('sources.wizard.manage.title', { name: source.name })}
      label={t('sources.wizard.manage.open')}
      closeLabel={t('sources.wizard.manage.close')}
      connectorId={source.connector_id || source.kind}
      busy={busy}
      error={error}
      notice={notice}
      wide={false}
      onClose={onClose}
    >
      {choices.length === 0 ? (
        <p className="wz-hint">
          {t(busy ? 'sources.wizard.loadingTables' : 'sources.wizard.discoverEmpty')}
        </p>
      ) : (
        <TablePicker choices={choices} picked={picked} disabled={busy} onChange={setPicked} />
      )}
      {removals.length > 0 ? (
        <p className="wz-hint">{t('sources.wizard.manage.keptNote')}</p>
      ) : null}
      <div className="wz-nav">
        <button type="button" className="wz-back" disabled={busy} onClick={handleReload}>
          {t('sources.wizard.reload')}
        </button>
        <button
          type="button"
          className="src-stage-go"
          disabled={busy || changes === 0}
          onClick={() => void handleSave()}
        >
          {changes === 0
            ? t('sources.wizard.manage.save')
            : t('sources.wizard.manage.saveCount', { add: tasks.length, remove: removals.length })}
        </button>
      </div>
    </WizardFrame>
  )
}
