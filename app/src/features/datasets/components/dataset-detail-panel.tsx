import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import uploadCloud from 'react-useanimations/lib/uploadCloud'
import { Button } from '../../../components/ui/button.tsx'
import { EmptyState, ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Icon } from '../../../components/ui/icon.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { TextField } from '../../../components/ui/text-field.tsx'
import { keys } from '../../../lib/query/keys.ts'
import {
  appendRow,
  deleteDataset,
  getDataset,
  loadCsv,
  readRows,
} from '../services/datasets.service.ts'

const PAGE_SIZE = 20

export function DatasetDetailPanel({
  workspaceId,
  datasetId,
  onDeleted,
}: {
  workspaceId: string
  datasetId: string
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const [offset, setOffset] = useState(0)
  const [cells, setCells] = useState<Record<string, string>>({})
  const detail = useQuery({
    queryKey: keys.dataset(workspaceId, datasetId),
    queryFn: () => getDataset(workspaceId, datasetId),
  })
  const rows = useQuery({
    queryKey: keys.rows(workspaceId, datasetId, offset),
    queryFn: () => readRows(workspaceId, datasetId, PAGE_SIZE, offset),
  })
  const refresh = () => client.invalidateQueries({ queryKey: ['rows', workspaceId, datasetId] })

  const add = useMutation({
    mutationFn: () =>
      appendRow(
        workspaceId,
        datasetId,
        (detail.data?.columns ?? []).map((c) => cells[c.name] ?? ''),
      ),
    onSuccess: async () => {
      setCells({})
      await refresh()
    },
  })
  const upload = useMutation({
    mutationFn: async (file: File) => loadCsv(workspaceId, datasetId, await file.text()),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: () => deleteDataset(workspaceId, datasetId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: keys.datasets(workspaceId) })
      onDeleted()
    },
  })

  const columns = detail.data?.columns ?? []
  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file !== undefined) upload.mutate(file)
    e.target.value = ''
  }
  const submitRow = (e: FormEvent) => {
    e.preventDefault()
    add.mutate()
  }
  const total = rows.data?.total ?? 0

  return (
    <Panel
      title={detail.data?.name ?? t('datasets.rowsTitle')}
      action={
        <Button
          tone="danger"
          onClick={() => window.confirm(t('datasets.confirmDelete')) && remove.mutate()}
        >
          {t('common.delete')}
        </Button>
      }
    >
      {detail.isPending ? <LoadingLine /> : null}
      <ErrorBanner error={detail.error ?? rows.error ?? remove.error} />
      <div className="mb-4 overflow-x-auto">
        {rows.data?.rows.length === 0 ? (
          <EmptyState title={t('datasets.noRows')} detail={t('datasets.csvHint')} />
        ) : (
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.name}>
                    {c.name} <span className="d-muted font-normal">({c.type_name})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(rows.data?.rows ?? []).map((r, i) => (
                <tr key={`${offset}-${i}`}>
                  {r.cells.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="mb-6 flex items-center justify-between gap-3 text-xs">
        <span className="d-muted">{t('datasets.total', { count: total })}</span>
        <span className="flex gap-2">
          <Button
            tone="quiet"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            {t('datasets.previous')}
          </Button>
          <Button
            tone="quiet"
            disabled={offset + PAGE_SIZE >= total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            {t('datasets.next')}
          </Button>
        </span>
      </div>

      <form onSubmit={submitRow} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {columns.map((c) => (
            <TextField
              key={c.name}
              label={c.name}
              value={cells[c.name] ?? ''}
              onChange={(e) => setCells({ ...cells, [c.name]: e.target.value })}
            />
          ))}
        </div>
        <ErrorBanner error={add.error} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={add.isPending || columns.length === 0}>
            {t('datasets.addRow')}
          </Button>
          <label className="d-btn d-btn-quiet inline-flex items-center gap-1">
            <Icon animation={uploadCloud} size={18} />
            {t('datasets.uploadCsv')}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
          </label>
        </div>
        <ErrorBanner error={upload.error} />
      </form>
    </Panel>
  )
}
