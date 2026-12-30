import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { keys } from '../../../lib/query/keys.ts'
import '../../../styles/sources.css'
import { ConnectorWizard } from '../components/connector-wizard.tsx'
import { listWarehouseTables } from '../../datasets/services/datasets.service.ts'
import { ConnectStage } from '../components/connect-stage.tsx'
import { ManageTables } from '../components/manage-tables.tsx'
import { SourceList, type SourceNote, type SourceUsage } from '../components/source-list.tsx'
import {
  deleteSource,
  disableSource,
  listCatalogSources,
  listConnectors,
  testSource,
} from '../services/sources.service.ts'
import type { CatalogSource } from '../types/source.types.ts'

export function SourcesPage() {
  const { t } = useTranslation()
  const { workspaceId } = useWorkspace()
  const queryClient = useQueryClient()
  const [wizardOpen, setWizardOpen] = useState(false)
  const [reconnectId, setReconnectId] = useState<string | null>(null)
  const [note, setNote] = useState<SourceNote | null>(null)
  const [managing, setManaging] = useState<CatalogSource | null>(null)

  const connectorsQuery = useQuery({
    queryKey: keys.connectors,
    queryFn: listConnectors,
    staleTime: 300_000,
  })

  const sourcesQuery = useQuery({
    queryKey: keys.sources(workspaceId ?? ''),
    queryFn: () => listCatalogSources(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })

  const tablesQuery = useQuery({
    queryKey: keys.warehouseTables(workspaceId ?? ''),
    queryFn: () => listWarehouseTables(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: keys.sources(workspaceId ?? '') })
    void queryClient.invalidateQueries({ queryKey: keys.warehouseTables(workspaceId ?? '') })
  }
  const failed = (src: CatalogSource, text: string) => setNote({ id: src.id, tone: 'bad', text })

  const testMutation = useMutation({
    mutationFn: (src: CatalogSource) => testSource(workspaceId ?? '', src.id),
    onMutate: () => setNote(null),
    onSuccess: (res, src) => {
      setNote({ id: src.id, tone: res.ok ? 'good' : 'bad', text: res.message })
      refresh()
    },
    onError: (_, src) => failed(src, t('sources.testFailed')),
  })

  const disableMutation = useMutation({
    mutationFn: (src: CatalogSource) => disableSource(workspaceId ?? '', src.id),
    onMutate: () => setNote(null),
    onSuccess: refresh,
    onError: (_, src) => failed(src, t('sources.disableFailed')),
  })

  const deleteMutation = useMutation({
    mutationFn: (src: CatalogSource) => deleteSource(workspaceId ?? '', src.id),
    onMutate: () => setNote(null),
    onSuccess: refresh,
    onError: (_, src) => failed(src, t('sources.remove.failed')),
  })

  if (!workspaceId) return null

  const sources = sourcesQuery.data ?? []
  const usage: Record<string, SourceUsage> = {}
  for (const tbl of tablesQuery.data ?? []) {
    if (tbl.origin_kind !== 'source') continue
    const prev = usage[tbl.origin_id] ?? { tables: 0, rows: 0 }
    usage[tbl.origin_id] = { tables: prev.tables + 1, rows: prev.rows + tbl.row_count }
  }
  const startWith = (connectorId: string | null) => {
    setReconnectId(connectorId)
    setWizardOpen(true)
  }

  return (
    <div className="src-page">
      <header className="src-head">
        <h1>{t('sources.hero')}</h1>
        <p>{t('sources.heroSub')}</p>
      </header>

      {/* Panels opened from the list below would otherwise appear out of view. */}
      {managing || wizardOpen ? (
        <div ref={(el) => el?.scrollIntoView?.({ block: 'nearest' })} aria-hidden="true" />
      ) : null}

      {managing ? (
        <ManageTables
          key={managing.id}
          workspaceId={workspaceId}
          source={managing}
          onClose={() => setManaging(null)}
          onChanged={() => {
            void queryClient.invalidateQueries({ queryKey: keys.sources(workspaceId) })
            void queryClient.invalidateQueries({ queryKey: keys.warehouseTables(workspaceId) })
          }}
        />
      ) : wizardOpen ? (
        <ConnectorWizard
          workspaceId={workspaceId}
          connectors={connectorsQuery.data ?? []}
          initialConnectorId={reconnectId}
          onClose={() => {
            setWizardOpen(false)
            setReconnectId(null)
          }}
          onCreated={() => {
            void queryClient.invalidateQueries({ queryKey: keys.sources(workspaceId) })
            void queryClient.invalidateQueries({ queryKey: keys.warehouseTables(workspaceId) })
          }}
        />
      ) : (
        <>
          <ConnectStage connectors={connectorsQuery.data ?? []} onConnect={startWith} />

          <section className="src-mine">
            <div className="src-mine-head">
              <h2>
                {t('sources.yourSources')} <span>{sources.length}</span>
              </h2>
              <button type="button" onClick={() => startWith(null)} className="src-link">
                {t('sources.addSource')}
              </button>
            </div>
            {sources.length === 0 ? (
              <p className="src-none">{t('sources.emptyDetail')}</p>
            ) : (
              <SourceList
                workspaceId={workspaceId}
                note={note}
                sources={sources}
                usage={usage}
                busyId={
                  testMutation.isPending
                    ? (testMutation.variables?.id ?? null)
                    : disableMutation.isPending
                      ? (disableMutation.variables?.id ?? null)
                      : deleteMutation.isPending
                        ? (deleteMutation.variables?.id ?? null)
                        : null
                }
                onTest={(src) => testMutation.mutate(src)}
                onReconnect={(src) => startWith(src.connector_id || src.kind)}
                onDisable={(src) => disableMutation.mutate(src)}
                onTables={setManaging}
                onDelete={(src) => deleteMutation.mutate(src)}
                onSaved={(src, connectionChanged) => {
                  refresh()
                  if (connectionChanged) testMutation.mutate(src)
                  else setNote({ id: src.id, tone: 'good', text: t('sources.edit.saved') })
                }}
              />
            )}
          </section>
        </>
      )}
    </div>
  )
}
