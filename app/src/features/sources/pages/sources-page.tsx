import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { ConnectorWizard } from '../components/connector-wizard.tsx'
import { SourceList } from '../components/source-list.tsx'
import {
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
  const [feedback, setFeedback] = useState<string | null>(null)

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

  const testMutation = useMutation({
    mutationFn: (src: CatalogSource) => testSource(workspaceId ?? '', src.id),
    onSuccess: (res) => {
      setFeedback(res.message)
      void queryClient.invalidateQueries({ queryKey: keys.sources(workspaceId ?? '') })
    },
  })

  const disableMutation = useMutation({
    mutationFn: (src: CatalogSource) => disableSource(workspaceId ?? '', src.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.sources(workspaceId ?? '') })
    },
  })

  if (!workspaceId) return null

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="m-0 text-2xl font-extrabold tracking-tight">{t('sources.title')}</h1>
          <p className="d-muted m-0 mt-1 text-sm">{t('sources.subtitle')}</p>
        </div>
        {!wizardOpen ? (
          <button
            type="button"
            onClick={() => {
              setReconnectId(null)
              setWizardOpen(true)
            }}
            className="d-btn d-btn-primary shrink-0 text-sm"
          >
            {t('sources.addSource')}
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div role="status" className="rounded-xl border border-[var(--d-line)] px-4 py-2.5 text-xs">
          {feedback}
        </div>
      ) : null}

      {wizardOpen ? (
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
          }}
        />
      ) : (
        <SourceList
          sources={sourcesQuery.data ?? []}
          busyId={
            testMutation.isPending
              ? (testMutation.variables?.id ?? null)
              : disableMutation.isPending
                ? (disableMutation.variables?.id ?? null)
                : null
          }
          onAdd={() => {
            setReconnectId(null)
            setWizardOpen(true)
          }}
          onTest={(src) => testMutation.mutate(src)}
          onReconnect={(src) => {
            setReconnectId(src.connector_id || src.kind)
            setWizardOpen(true)
          }}
          onDisable={(src) => disableMutation.mutate(src)}
        />
      )}
    </div>
  )
}
