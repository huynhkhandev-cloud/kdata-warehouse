import { useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AnimatedIcon } from '../../landing/components/animated-icon.tsx'
import {
  isForbiddenHost,
  parsePostgresUrl,
  validateFirebaseJson,
} from '../schemas/source.schema.ts'
import {
  confirmObject,
  discoverSource,
  listSourceOptions,
  previewSource,
  saveObjectMapping,
  registerCatalogSource,
  startOAuth,
  testSource,
} from '../services/sources.service.ts'
import { ColumnMapper } from './column-mapper.tsx'
import { HeaderRowGrid } from './header-row-grid.tsx'
import { draftFromColumns, draftFromGrid, guessHeaderRow } from '../lib/draft.ts'
import type {
  ConfirmResult,
  ConnectorSpec,
  DiscoveredObject,
  DraftColumn,
  OptionItem,
  PreviewResult,
} from '../types/source.types.ts'

type Step = 'catalog' | 'connect' | 'pick' | 'objects' | 'preview' | 'map' | 'schedule' | 'done'

const STEPS: readonly Step[] = [
  'catalog',
  'connect',
  'pick',
  'objects',
  'preview',
  'map',
  'schedule',
  'done',
]

/** Fields the user picks from a list; nobody types an id. */
function pickFields(connectorId: string): readonly string[] {
  if (connectorId === 'google_sheets') return ['spreadsheet_id']
  if (connectorId === 'google_ads') return ['customer_id', 'report_preset']
  if (connectorId === 'meta_ads') return ['ad_account_id', 'report_preset']
  if (connectorId === 'tiktok_ads') return ['advertiser_id', 'report_preset']
  return []
}

interface ConnectorWizardProps {
  readonly workspaceId: string
  readonly connectors: readonly ConnectorSpec[]
  readonly initialConnectorId?: string | null
  readonly onClose: () => void
  readonly onCreated: () => void
}

function pickedKind(objects: readonly DiscoveredObject[], id: string): string {
  return objects.find((o) => o.id === id)?.kind ?? ''
}

export function ConnectorWizard({
  workspaceId,
  connectors,
  initialConnectorId,
  onClose,
  onCreated,
}: ConnectorWizardProps) {
  const { t } = useTranslation()
  const preselected = initialConnectorId
    ? (connectors.find((c) => c.id === initialConnectorId) ?? null)
    : null

  const [step, setStep] = useState<Step>(preselected ? 'connect' : 'catalog')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<ConnectorSpec | null>(preselected)
  const [sourceName, setSourceName] = useState(preselected?.display_name ?? '')
  const [schedule, setSchedule] = useState('daily_06')
  const [createdSourceId, setCreatedSourceId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // PostgreSQL form state
  const [connString, setConnString] = useState('')
  const [pgHost, setPgHost] = useState('')
  const [pgPort, setPgPort] = useState('5432')
  const [pgDb, setPgDb] = useState('')
  const [pgUser, setPgUser] = useState('')
  const [pgPassword, setPgPassword] = useState('')
  const [pgSsl, setPgSsl] = useState<'require' | 'verify-full' | 'disable'>('require')

  // Firebase state
  const [firebaseProject, setFirebaseProject] = useState('')
  const [firebaseSecret, setFirebaseSecret] = useState('')

  // Discovery & preview state
  const [objects, setObjects] = useState<readonly DiscoveredObject[]>([])
  const [pickedObject, setPickedObject] = useState('')
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [choices, setChoices] = useState<Readonly<Record<string, string>>>({})
  const [optionLists, setOptionLists] = useState<Readonly<Record<string, readonly OptionItem[]>>>(
    {},
  )
  const [headerRow, setHeaderRow] = useState(1)
  const [draftCols, setDraftCols] = useState<readonly DraftColumn[]>([])
  const [result, setResult] = useState<ConfirmResult | null>(null)

  const filtered = connectors.filter((c) => {
    const needle = search.trim().toLowerCase()
    if (!needle) return true
    return (
      c.display_name.toLowerCase().includes(needle) ||
      c.id.toLowerCase().includes(needle) ||
      c.category.toLowerCase().includes(needle)
    )
  })

  const stepIndex = STEPS.indexOf(step)
  const isSheet = pickedKind(objects, pickedObject) === 'sheet_tab'
  const grid = preview?.rows ?? []

  const handleParseConnString = () => {
    const parsed = parsePostgresUrl(connString)
    if (!parsed) {
      setError(t('sources.wizard.testFail'))
      return
    }
    setError(null)
    if (parsed.host) setPgHost(parsed.host)
    if (parsed.port) setPgPort(String(parsed.port))
    if (parsed.database) setPgDb(parsed.database)
    if (parsed.username) setPgUser(parsed.username)
    if (parsed.password) setPgPassword(parsed.password)
    if (parsed.ssl_mode) setPgSsl(parsed.ssl_mode)
  }

  const handleFirebaseFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const check = validateFirebaseJson(text)
    if (!check.ok) {
      setError(t('sources.wizard.firebaseInvalid'))
      setFirebaseProject('')
      setFirebaseSecret('')
      return
    }
    setError(null)
    setFirebaseProject(check.projectId)
    setFirebaseSecret(text)
    setNotice(t('sources.wizard.firebaseValid', { project: check.projectId }))
  }

  const handleOAuthStart = async () => {
    if (!selected) return
    setBusy(true)
    setError(null)
    try {
      const res = await startOAuth(workspaceId, selected.id, '/app/sources')
      setNotice(t('sources.wizard.oauthPending'))
      if (res.authorize_url && typeof window !== 'undefined') {
        window.open(res.authorize_url, '_blank', 'noopener,noreferrer')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleConnectAndDiscover = async () => {
    if (!selected) return
    setError(null)
    setNotice(null)

    let configJson = '{}'
    let secret = ''
    if (selected.id === 'postgres') {
      if (!pgHost.trim() || !pgDb.trim() || !pgUser.trim()) {
        setError(t('sources.errors.required'))
        return
      }
      if (isForbiddenHost(pgHost)) {
        setError(t('sources.errors.ssrf'))
        return
      }
      configJson = JSON.stringify({
        host: pgHost.trim(),
        port: Number(pgPort) || 5432,
        database: pgDb.trim(),
        username: pgUser.trim(),
        ssl_mode: pgSsl,
      })
      secret = pgPassword
    } else if (selected.id === 'firebase') {
      if (!firebaseProject) {
        setError(t('sources.wizard.firebaseInvalid'))
        return
      }
      configJson = JSON.stringify({ project_id: firebaseProject, database_id: '(default)' })
      secret = firebaseSecret
    }

    setBusy(true)
    try {
      const displayName = sourceName.trim() || selected.display_name
      const created = await registerCatalogSource(workspaceId, {
        name: displayName,
        connector_id: selected.id,
        config_json: configJson,
        secret,
      })
      setCreatedSourceId(created.id)
      // Wipe raw secret from React memory immediately after sealing on server.
      setPgPassword('')
      setFirebaseSecret('')

      const tested = await testSource(workspaceId, created.id)
      if (!tested.ok) {
        setError(tested.message || t('sources.wizard.testFail'))
        return
      }
      setNotice(t('sources.wizard.testOk'))
      const found = await discoverSource(workspaceId, created.id)
      setObjects(found)
      if (found.length > 0) setPickedObject(found[0]!.id)
      const fields = pickFields(selected.id)
      if (fields.length > 0) {
        const lists: Record<string, readonly OptionItem[]> = {}
        for (const f of fields) {
          lists[f] = await listSourceOptions(workspaceId, created.id, f)
        }
        setOptionLists(lists)
        setChoices(
          Object.fromEntries(
            fields.map((f) => [f, lists[f]?.length === 1 ? lists[f]![0]!.value : '']),
          ),
        )
        setStep('pick')
      } else {
        setStep('objects')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleLoadPreview = async () => {
    if (!createdSourceId) {
      setStep('preview')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (pickedObject) {
        const res = await previewSource(workspaceId, createdSourceId, pickedObject, 50)
        setPreview(res)
        if (pickedKind(objects, pickedObject) === 'sheet_tab') {
          const guess = guessHeaderRow(res.rows)
          setHeaderRow(guess)
          setDraftCols(draftFromGrid(res.rows, guess).columns)
        } else {
          setDraftCols(draftFromColumns(res).columns)
        }
      }
      setStep('preview')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handlePickHeader = (row: number) => {
    setHeaderRow(row)
    setDraftCols(draftFromGrid(grid, row).columns)
  }

  const handleFinish = async () => {
    if (!createdSourceId || !pickedObject) return
    if (!draftCols.some((c) => c.included)) {
      setError(t('sources.wizard.map.needOne'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      const objName = objects.find((o) => o.id === pickedObject)?.name ?? pickedObject
      await saveObjectMapping(workspaceId, createdSourceId, {
        objectId: pickedObject,
        displayName: objName,
        headerRow: isSheet ? headerRow : 1,
        configJson: Object.keys(choices).length > 0 ? JSON.stringify(choices) : '',
        columns: draftCols,
      })
      const done = await confirmObject(workspaceId, createdSourceId, pickedObject)
      setResult(done)
      onCreated()
      setStep('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="d-card grid gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-xl font-bold">{t('sources.wizard.title')}</h2>
          <p className="d-muted m-0 mt-0.5 text-xs">
            {stepIndex + 1}/{STEPS.length} · {t(`sources.wizard.steps.${step}`)}
          </p>
        </div>
        <button type="button" onClick={onClose} className="d-btn d-btn-quiet text-xs">
          {t('sources.wizard.cancel')}
        </button>
      </div>

      {/* Responsive progress bar */}
      <ol className="m-0 grid list-none grid-cols-3 gap-1.5 p-0 sm:grid-cols-8">
        {STEPS.map((s, idx) => (
          <li
            key={s}
            aria-current={s === step ? 'step' : undefined}
            className={`truncate rounded-full px-2 py-1 text-center text-[11px] font-semibold ${
              idx <= stepIndex
                ? 'bg-[var(--d-accent)] text-white'
                : 'bg-slate-500/10 text-[var(--d-muted)]'
            }`}
          >
            {t(`sources.wizard.steps.${s}`)}
          </li>
        ))}
      </ol>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#dc2626]/35 bg-[#dc2626]/10 px-3.5 py-2.5 text-xs font-medium text-[#b91c1c] dark:text-[#fecaca]"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-[#059669]/30 bg-[#059669]/10 px-3.5 py-2.5 text-xs font-medium"
        >
          {notice}
        </div>
      ) : null}

      {step === 'catalog' ? (
        <div className="grid gap-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('sources.wizard.searchPlaceholder')}
            className="d-input w-full"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((conn) => (
              <button
                key={conn.id}
                type="button"
                onClick={() => {
                  setSelected(conn)
                  setSourceName(conn.display_name)
                  setError(null)
                  setNotice(null)
                  setStep('connect')
                }}
                className="d-card flex cursor-pointer flex-col items-start gap-1.5 p-4 text-left transition-transform hover:-translate-y-0.5"
              >
                <span className="text-sm font-bold">{conn.display_name}</span>
                <span className="d-muted text-xs">{conn.description}</span>
                <span className="mt-1 rounded-full bg-[var(--d-accent)]/12 px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--d-accent)]">
                  {conn.connection_method.replace(/_/g, ' ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {step === 'connect' && selected ? (
        <div className="grid gap-4">
          <label className="grid gap-1 text-xs font-semibold">
            {t('sources.wizard.sourceName')}
            <input
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="d-input"
            />
          </label>

          {selected.id === 'postgres' ? (
            <div className="grid gap-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <input
                  type="text"
                  value={connString}
                  onChange={(e) => setConnString(e.target.value)}
                  placeholder={t('sources.wizard.connStringPlaceholder')}
                  aria-label={t('sources.wizard.connStringLabel')}
                  className="d-input w-full"
                />
                <button
                  type="button"
                  onClick={handleParseConnString}
                  className="d-btn d-btn-quiet text-xs whitespace-nowrap"
                >
                  {t('sources.wizard.parseConnString')}
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.host')}
                  <input
                    value={pgHost}
                    onChange={(e) => setPgHost(e.target.value)}
                    className="d-input"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.port')}
                  <input
                    value={pgPort}
                    onChange={(e) => setPgPort(e.target.value)}
                    className="d-input"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.database')}
                  <input
                    value={pgDb}
                    onChange={(e) => setPgDb(e.target.value)}
                    className="d-input"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.username')}
                  <input
                    value={pgUser}
                    onChange={(e) => setPgUser(e.target.value)}
                    className="d-input"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.password')}
                  <input
                    type="password"
                    value={pgPassword}
                    onChange={(e) => setPgPassword(e.target.value)}
                    className="d-input"
                  />
                </label>
                <label className="grid gap-1 text-xs font-semibold">
                  {t('sources.wizard.sslMode')}
                  <select
                    value={pgSsl}
                    onChange={(e) =>
                      setPgSsl(e.target.value as 'require' | 'verify-full' | 'disable')
                    }
                    className="d-input"
                  >
                    <option value="require">require (recommended)</option>
                    <option value="verify-full">verify-full</option>
                    <option value="disable">disable</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {selected.id === 'firebase' ? (
            <label className="grid cursor-pointer justify-items-center gap-2 rounded-2xl border-2 border-dashed border-[var(--d-line)] p-6 text-center text-xs">
              <AnimatedIcon name="lock" size={24} />
              <span>{t('sources.wizard.firebaseDrop')}</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFirebaseFile(e)}
                className="sr-only"
              />
            </label>
          ) : null}

          {selected.connection_method === 'oauth' ? (
            <div className="grid gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOAuthStart()}
                className="d-btn d-btn-primary inline-flex w-fit items-center gap-2"
              >
                <AnimatedIcon name="shield" size={16} strokeColor="#ffffff" />
                <span>{t('sources.wizard.oauthBtn', { provider: selected.display_name })}</span>
              </button>
              <p className="d-muted m-0 text-xs">{t('sources.wizard.oauthHint')}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('catalog')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConnectAndDiscover()}
              className="d-btn d-btn-primary text-xs"
            >
              {t('sources.wizard.testBtn')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'pick' ? (
        <div className="grid gap-4">
          {pickFields(selected?.id ?? '').map((f) => (
            <label key={f} className="grid gap-1 text-xs font-semibold">
              {t(`sources.wizard.pick.${f}`)}
              <select
                value={choices[f] ?? ''}
                onChange={(e) => setChoices({ ...choices, [f]: e.target.value })}
                className="d-input"
              >
                <option value="">{t('sources.wizard.pick.choose')}</option>
                {(optionLists[f] ?? []).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.hint ? `${o.label} · ${o.hint}` : o.label}
                  </option>
                ))}
              </select>
              {(optionLists[f] ?? []).length === 0 ? (
                <span className="d-muted font-normal">{t('sources.wizard.pick.empty')}</span>
              ) : null}
            </label>
          ))}
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('connect')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              disabled={pickFields(selected?.id ?? '').some((f) => !choices[f])}
              onClick={() => setStep('objects')}
              className="d-btn d-btn-primary text-xs"
            >
              {t('sources.wizard.next')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'objects' ? (
        <div className="grid gap-4">
          {objects.length === 0 ? (
            <p className="d-muted m-0 text-sm">{t('sources.wizard.discoverEmpty')}</p>
          ) : (
            <div className="grid gap-2">
              {objects.map((obj) => (
                <label
                  key={obj.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--d-line)] px-3.5 py-2.5 text-sm"
                >
                  <input
                    type="radio"
                    name="discovered-object"
                    checked={pickedObject === obj.id}
                    onChange={() => setPickedObject(obj.id)}
                  />
                  <span className="font-semibold">{obj.name}</span>
                  <span className="d-muted ml-auto text-xs">{obj.schema_name}</span>
                </label>
              ))}
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('connect')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleLoadPreview()}
              className="d-btn d-btn-primary text-xs"
            >
              {t('sources.wizard.next')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'preview' ? (
        <div className="grid gap-4">
          <p className="d-muted m-0 text-xs">{t('sources.wizard.previewLimit')}</p>
          {preview && preview.warnings.length > 0 ? (
            <div className="rounded-xl border border-[#d97706]/30 bg-[#d97706]/10 px-3 py-2 text-xs">
              {preview.warnings.join(' ')}
            </div>
          ) : null}
          {isSheet && preview ? (
            <p className="d-muted m-0 text-xs">{t('sources.wizard.map.headerHint')}</p>
          ) : null}
          {isSheet && preview && grid.length > 0 ? (
            <HeaderRowGrid grid={grid} headerRow={headerRow} onPick={handlePickHeader} />
          ) : !preview || preview.rows.length === 0 ? (
            <p className="d-muted m-0 text-sm">{t('sources.wizard.previewEmpty')}</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--d-line)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--d-line)]">
                    {preview.columns.map((c) => (
                      <th key={c.name} className="px-3 py-2 font-semibold whitespace-nowrap">
                        {c.name} <span className="d-muted font-normal">({c.type_name})</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.slice(0, 50).map((row, rIdx) => (
                    <tr key={rIdx} className="border-b border-[var(--d-line)] last:border-0">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-1.5 whitespace-nowrap">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('objects')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              onClick={() => setStep('map')}
              className="d-btn d-btn-primary text-xs"
            >
              {t('sources.wizard.next')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'map' ? (
        <div className="grid gap-4">
          <ColumnMapper columns={draftCols} onChange={setDraftCols} />
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('preview')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              onClick={() => setStep('schedule')}
              className="d-btn d-btn-primary text-xs"
            >
              {t('sources.wizard.next')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'schedule' ? (
        <div className="grid gap-4">
          <label className="grid gap-1 text-xs font-semibold">
            {t('sources.wizard.sourceName')}
            <input
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="d-input"
            />
          </label>
          <label className="grid gap-1 text-xs font-semibold">
            {t('sources.wizard.schedulePreset')}
            <select
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="d-input"
            >
              <option value="manual">{t('sources.wizard.schedules.manual')}</option>
              <option value="every_hour">{t('sources.wizard.schedules.every_hour')}</option>
              <option value="daily_06">{t('sources.wizard.schedules.daily_06')}</option>
              <option value="weekly_mon">{t('sources.wizard.schedules.weekly_mon')}</option>
            </select>
          </label>
          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('map')}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('sources.wizard.back')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleFinish()}
              className="d-btn d-btn-primary text-xs"
            >
              {busy ? t('sources.wizard.map.loading') : t('sources.wizard.finish')}
            </button>
          </div>
        </div>
      ) : null}

      {step === 'done' ? (
        <div className="grid justify-items-center gap-4 py-8 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-[#059669]/12 text-[#059669]">
            <AnimatedIcon name="checkCircle" size={28} strokeColor="#059669" />
          </span>
          <h3 className="m-0 text-lg font-bold">{t('sources.wizard.doneTitle')}</h3>
          <p className="d-muted m-0 max-w-md text-sm">
            {t('sources.wizard.doneBody', { name: sourceName || selected?.display_name || '' })}
          </p>
          {result ? (
            <p className="m-0 text-sm font-semibold">
              {t('sources.wizard.map.result', {
                loaded: result.rows_loaded,
                rejected: result.rows_rejected,
                table: result.bronze_table,
              })}
            </p>
          ) : null}
          {result && result.new_columns.length > 0 ? (
            <div
              role="status"
              className="max-w-md rounded-xl border border-[#d97706]/35 bg-[#d97706]/10 px-3.5 py-2 text-left text-xs font-medium"
            >
              <p className="m-0 font-bold">{t('sources.wizard.drift.title')}</p>
              <p className="m-0 mt-1">
                {t('sources.wizard.drift.body', { columns: result.new_columns.join(', ') })}
              </p>
            </div>
          ) : null}
          <button type="button" onClick={onClose} className="d-btn d-btn-primary text-xs">
            {t('sources.wizard.backToList')}
          </button>
        </div>
      ) : null}
    </section>
  )
}
