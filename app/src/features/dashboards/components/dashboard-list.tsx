import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/button.tsx'
import { EmptyState, ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { TextField } from '../../../components/ui/text-field.tsx'
import { listMetrics } from '../../metrics/services/metrics.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import {
  createDashboard,
  deleteDashboard,
  getDashboard,
  listDashboards,
} from '../services/dashboards.service.ts'

function DashboardView({ workspaceId, id }: { workspaceId: string; id: string }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const q = useQuery({
    queryKey: keys.dashboard(workspaceId, id),
    queryFn: () => getDashboard(workspaceId, id),
  })
  const remove = useMutation({
    mutationFn: () => deleteDashboard(workspaceId, id),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.dashboards(workspaceId) }),
  })
  return (
    <Panel
      title={q.data?.name ?? '…'}
      action={
        <Button
          tone="danger"
          onClick={() => window.confirm(t('dashboards.confirmDelete')) && remove.mutate()}
        >
          {t('common.delete')}
        </Button>
      }
    >
      {q.isPending ? <LoadingLine /> : null}
      <ErrorBanner error={q.error ?? remove.error} />
      <div className="grid gap-3 sm:grid-cols-3">
        {(q.data?.values ?? []).map((v, i) => (
          <motion.div
            key={v.metric_id}
            className="d-row p-4"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08, duration: 0.45 }}
          >
            <p className="d-muted m-0 text-xs">{v.metric_name}</p>
            <p className="d-accent mt-2 mb-0 text-3xl font-light">{v.value}</p>
          </motion.div>
        ))}
      </div>
    </Panel>
  )
}

export function DashboardList({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [formError, setFormError] = useState<string | null>(null)
  const list = useQuery({
    queryKey: keys.dashboards(workspaceId),
    queryFn: () => listDashboards(workspaceId),
  })
  const metrics = useQuery({
    queryKey: keys.metrics(workspaceId),
    queryFn: () => listMetrics(workspaceId),
  })
  const create = useMutation({
    mutationFn: () => createDashboard(workspaceId, name.trim(), picked),
    onSuccess: async () => {
      setName('')
      setPicked([])
      await client.invalidateQueries({ queryKey: keys.dashboards(workspaceId) })
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem =
      name.trim() === ''
        ? t('dashboards.errName')
        : picked.length === 0
          ? t('dashboards.errMetrics')
          : null
    setFormError(problem)
    if (problem === null) create.mutate()
  }
  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  return (
    <div className="grid gap-6">
      {list.isPending ? <LoadingLine /> : null}
      <ErrorBanner error={list.error} />
      {list.data?.length === 0 ? (
        <EmptyState title={t('dashboards.emptyTitle')} detail={t('dashboards.emptyDetail')} />
      ) : null}
      {(list.data ?? []).map((d) => (
        <DashboardView key={d.id} workspaceId={workspaceId} id={d.id} />
      ))}
      <Panel title={t('dashboards.newTitle')}>
        {metrics.data?.length === 0 ? (
          <EmptyState title={t('dashboards.noMetrics')} detail={t('metrics.emptyDetail')} />
        ) : (
          <form onSubmit={submit} className="grid gap-4 sm:max-w-md" noValidate>
            <TextField
              label={t('common.name')}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <fieldset className="m-0 grid gap-2 border-0 p-0">
              <legend className="d-label mb-1">{t('dashboards.pickMetrics')}</legend>
              {(metrics.data ?? []).map((m) => (
                <label key={m.id} className="d-label flex items-center gap-2 font-normal">
                  <input
                    type="checkbox"
                    checked={picked.includes(m.id)}
                    onChange={() => toggle(m.id)}
                  />
                  {m.name}
                </label>
              ))}
            </fieldset>
            {formError === null ? null : (
              <p role="alert" className="d-alert">
                {formError}
              </p>
            )}
            <ErrorBanner error={create.error} />
            <Button type="submit" disabled={create.isPending} className="w-fit">
              {t('common.create')}
            </Button>
          </form>
        )}
      </Panel>
    </div>
  )
}
