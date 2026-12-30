import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../styles/wizard.css'
import { isForbiddenHost, validateFirebaseJson } from '../schemas/source.schema.ts'
import { pgConfigJson, pgDraftFromLink } from '../lib/pg-draft.ts'
import {
  discoverSource,
  listSourceOptions,
  previewSource,
  registerCatalogSource,
  startOAuth,
  testSource,
} from '../services/sources.service.ts'
import { ColumnMapper } from './column-mapper.tsx'
import { draftFromColumns, draftFromGrid, guessHeaderRow } from '../lib/draft.ts'
import {
  runTableTasks,
  saveAndLoad,
  tableLabel,
  wholeTable,
  type TableOutcome,
} from '../lib/sync-tables.ts'
import type {
  ConnectorSpec,
  DiscoveredObject,
  DraftColumn,
  OptionItem,
  PreviewResult,
} from '../types/source.types.ts'
import type { PostgresDraft } from './wizard/postgres-fields.tsx'
import { StepCatalog } from './wizard/step-catalog.tsx'
import { StepObjects, StepPick } from './wizard/step-choose.tsx'
import { StepConnect } from './wizard/step-connect.tsx'
import { StepDone, StepSchedule } from './wizard/step-finish.tsx'
import { StepPreview } from './wizard/step-preview.tsx'
import { WizardFrame, WizardNav } from './wizard/wizard-frame.tsx'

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

const EMPTY_PG: PostgresDraft = {
  host: '',
  port: '5432',
  database: '',
  username: '',
  password: '',
  ssl_mode: 'require',
}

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
  const [selected, setSelected] = useState<ConnectorSpec | null>(preselected)
  const [sourceName, setSourceName] = useState(preselected?.display_name ?? '')
  const [schedule, setSchedule] = useState('daily_06')
  const [createdSourceId, setCreatedSourceId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [pg, setPg] = useState<PostgresDraft>(EMPTY_PG)

  // Firebase state
  const [firebaseProject, setFirebaseProject] = useState('')
  const [firebaseSecret, setFirebaseSecret] = useState('')

  // Discovery & preview state
  const [objects, setObjects] = useState<readonly DiscoveredObject[]>([])
  const [pickedObjects, setPickedObjects] = useState<readonly string[]>([])
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [choices, setChoices] = useState<Readonly<Record<string, string>>>({})
  const [optionLists, setOptionLists] = useState<Readonly<Record<string, readonly OptionItem[]>>>(
    {},
  )
  const [headerRow, setHeaderRow] = useState(1)
  const [draftCols, setDraftCols] = useState<readonly DraftColumn[]>([])
  const [outcomes, setOutcomes] = useState<readonly TableOutcome[]>([])

  // Choosing columns by hand is offered for a single table; several are taken as they are.
  const several = pickedObjects.length > 1
  const pickedObject = pickedObjects[0] ?? ''
  const isSheet = pickedKind(objects, pickedObject) === 'sheet_tab'
  const grid = preview?.rows ?? []
  const fields = pickFields(selected?.id ?? '')
  const steps = STEPS.filter(
    (s) => (s !== 'pick' || fields.length > 0) && ((s !== 'preview' && s !== 'map') || !several),
  )

  const handleChoose = (connector: ConnectorSpec) => {
    setSelected(connector)
    setSourceName(connector.display_name)
    setError(null)
    setNotice(null)
    setStep('connect')
  }

  const handlePasteLink = (link: string): boolean => {
    const next = pgDraftFromLink(pg, link)
    setError(next ? null : t('sources.wizard.linkInvalid'))
    if (next) setPg(next)
    return next !== null
  }

  const handleFirebaseFile = async (file: File) => {
    const text = await file.text()
    const check = validateFirebaseJson(text)
    if (!check.ok) {
      setError(t('sources.wizard.firebaseInvalid'))
      setNotice(null)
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

  const loadObjects = async (sourceId: string) => {
    const found = await discoverSource(workspaceId, sourceId)
    setObjects(found)
    setPickedObjects((prev) => {
      const kept = prev.filter((id) => found.some((o) => o.id === id))
      return kept.length === 0 && found.length === 1 ? [found[0]!.id] : kept
    })
  }

  /** Reads the table list again from the source already saved, so nothing is retyped. */
  const handleReload = async () => {
    if (!createdSourceId) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const tested = await testSource(workspaceId, createdSourceId)
      if (!tested.ok) {
        setError(tested.message || t('sources.wizard.testFail'))
        return
      }
      setNotice(t('sources.wizard.testOk'))
      await loadObjects(createdSourceId)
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
      if (!pg.host.trim() || !pg.database.trim() || !pg.username.trim()) {
        setError(t('sources.errors.required'))
        return
      }
      if (isForbiddenHost(pg.host)) {
        setError(t('sources.errors.ssrf'))
        return
      }
      configJson = pgConfigJson(pg)
      secret = pg.password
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
      setPg((prev) => ({ ...prev, password: '' }))
      setFirebaseSecret('')

      const tested = await testSource(workspaceId, created.id)
      if (!tested.ok) {
        setError(tested.message || t('sources.wizard.testFail'))
        return
      }
      setNotice(t('sources.wizard.testOk'))
      setObjects([])
      setPickedObjects([])
      // With nothing to pick first, move on now so a failed table read can be reloaded there.
      if (fields.length === 0) setStep('objects')
      await loadObjects(created.id)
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
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleLoadPreview = async () => {
    if (several) {
      setError(null)
      setNotice(null)
      setStep('schedule')
      return
    }
    if (!createdSourceId) {
      setStep('preview')
      return
    }
    setBusy(true)
    setError(null)
    setNotice(null)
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
    if (!several && !draftCols.some((c) => c.included)) {
      setError(t('sources.wizard.map.needOne'))
      return
    }
    setBusy(true)
    setError(null)
    const configJson = Object.keys(choices).length > 0 ? JSON.stringify(choices) : ''
    const chosen = objects.filter((o) => pickedObjects.includes(o.id))
    const tasks = several
      ? chosen.map((o) => wholeTable(workspaceId, createdSourceId, o, configJson))
      : chosen.map((o) => ({
          id: o.id,
          name: tableLabel(o),
          run: () =>
            saveAndLoad(workspaceId, createdSourceId, {
              objectId: o.id,
              displayName: tableLabel(o),
              headerRow: isSheet ? headerRow : 1,
              configJson,
              columns: draftCols,
            }),
        }))
    const done = await runTableTasks(tasks, (index, tableName) =>
      setNotice(
        t('sources.wizard.load.progress', { done: index, total: tasks.length, name: tableName }),
      ),
    )
    setNotice(null)
    setBusy(false)
    onCreated()
    if (done.every((o) => o.result === null)) {
      setError(t('sources.wizard.load.allFailed'))
      return
    }
    setOutcomes(done)
    setStep('done')
  }

  const name = sourceName || selected?.display_name || ''

  return (
    <WizardFrame
      steps={steps}
      step={step}
      title={t(`sources.wizard.ask.${step}`, { name: selected?.display_name ?? '' })}
      connectorId={step === 'catalog' ? null : (selected?.id ?? null)}
      busy={busy}
      error={error}
      notice={notice}
      wide={step === 'catalog' || step === 'preview' || step === 'map'}
      onClose={onClose}
    >
      {step === 'catalog' ? <StepCatalog connectors={connectors} onChoose={handleChoose} /> : null}

      {step === 'connect' && selected ? (
        <StepConnect
          connector={selected}
          name={sourceName}
          onName={setSourceName}
          pg={pg}
          onPg={setPg}
          onPasteLink={handlePasteLink}
          onKeyFile={(file) => void handleFirebaseFile(file)}
          onSignIn={() => void handleOAuthStart()}
          busy={busy}
          onBack={() => setStep('catalog')}
          onSubmit={() => void handleConnectAndDiscover()}
        />
      ) : null}

      {step === 'pick' ? (
        <StepPick
          fields={fields}
          optionLists={optionLists}
          choices={choices}
          onChoices={setChoices}
          onBack={() => setStep('connect')}
          onNext={() => setStep('objects')}
        />
      ) : null}

      {step === 'objects' ? (
        <StepObjects
          objects={objects}
          picked={pickedObjects}
          onPick={setPickedObjects}
          busy={busy}
          onReload={() => void handleReload()}
          onBack={() => setStep('connect')}
          onNext={() => void handleLoadPreview()}
        />
      ) : null}

      {step === 'preview' ? (
        <StepPreview
          preview={preview}
          isSheet={isSheet}
          headerRow={headerRow}
          onPickHeader={handlePickHeader}
          onBack={() => setStep('objects')}
          onNext={() => setStep('map')}
        />
      ) : null}

      {step === 'map' ? (
        <>
          <ColumnMapper columns={draftCols} onChange={setDraftCols} />
          <WizardNav
            onBack={() => setStep('preview')}
            onNext={() => setStep('schedule')}
            nextLabel={t('sources.wizard.next')}
          />
        </>
      ) : null}

      {step === 'schedule' ? (
        <StepSchedule
          name={sourceName}
          onName={setSourceName}
          schedule={schedule}
          onSchedule={setSchedule}
          busy={busy}
          onBack={() => setStep(several ? 'objects' : 'map')}
          onFinish={() => void handleFinish()}
        />
      ) : null}

      {step === 'done' ? <StepDone name={name} outcomes={outcomes} onClose={onClose} /> : null}
    </WizardFrame>
  )
}
