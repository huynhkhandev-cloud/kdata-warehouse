import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/button.tsx'
import { ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { SelectField } from '../../../components/ui/select-field.tsx'
import { getDataset } from '../../datasets/services/datasets.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import {
  deleteMetric,
  metricBreakdown,
  metricValue,
  type MetricSummary,
} from '../services/metrics.service.ts'

export function MetricCard({
  workspaceId,
  metric,
}: {
  workspaceId: string
  metric: MetricSummary
}) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const [by, setBy] = useState('')
  const value = useQuery({
    queryKey: keys.metricValue(workspaceId, metric.id),
    queryFn: () => metricValue(workspaceId, metric.id),
  })
  const dataset = useQuery({
    queryKey: keys.dataset(workspaceId, metric.dataset_id),
    queryFn: () => getDataset(workspaceId, metric.dataset_id),
  })
  const groups = useQuery({
    queryKey: keys.breakdown(workspaceId, metric.id, by),
    queryFn: () => metricBreakdown(workspaceId, metric.id, by),
    enabled: by !== '',
  })
  const remove = useMutation({
    mutationFn: () => deleteMetric(workspaceId, metric.id),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.metrics(workspaceId) }),
  })
  const numbers = (groups.data ?? []).map((g) => Math.abs(Number(g.value)) || 0)
  const peak = Math.max(1, ...numbers)

  return (
    <div className="d-row p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="m-0 text-sm font-semibold">{metric.name}</p>
          <p className="d-muted mt-0.5 mb-0 text-xs">
            {t(`metrics.agg.${metric.aggregation}`, metric.aggregation)}
          </p>
        </div>
        <Button
          tone="danger"
          onClick={() => window.confirm(t('metrics.confirmDelete')) && remove.mutate()}
        >
          {t('common.delete')}
        </Button>
      </div>
      <motion.p
        key={value.data}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="d-accent my-3 text-3xl font-light"
      >
        {value.isPending ? <LoadingLine /> : (value.data ?? '—')}
      </motion.p>
      <ErrorBanner error={value.error ?? remove.error ?? groups.error} />
      <SelectField
        label={t('metrics.breakdown')}
        value={by}
        onChange={(e) => setBy(e.target.value)}
        options={[
          { value: '', label: '—' },
          ...(dataset.data?.columns ?? []).map((c) => ({ value: c.name, label: c.name })),
        ]}
      />
      <ul className="m-0 mt-3 grid list-none gap-2 p-0">
        {(groups.data ?? []).map((g, i) => (
          <li key={g.group} className="text-xs">
            <div className="mb-1 flex justify-between">
              <span>{g.group || '∅'}</span>
              <span className="font-semibold">{g.value}</span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full"
              style={{ background: 'var(--d-line)' }}
            >
              <motion.div
                className="h-full origin-left rounded-full"
                style={{ background: 'var(--d-accent)', width: '100%' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: (numbers[i] ?? 0) / peak }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
