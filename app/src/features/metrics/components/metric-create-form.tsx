import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button } from '../../../components/ui/button.tsx'
import { EmptyState, ErrorBanner } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { SelectField } from '../../../components/ui/select-field.tsx'
import { TextField } from '../../../components/ui/text-field.tsx'
import { getDataset, listDatasets } from '../../datasets/services/datasets.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import { AGGREGATIONS, metricSchema, type MetricValues } from '../schemas/metric.schema.ts'
import { defineMetric } from '../services/metrics.service.ts'

export function MetricCreateForm({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const schema = useMemo(() => metricSchema(t), [t])
  const form = useForm<MetricValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      dataset_id: '',
      aggregation: 'count',
      column: '',
      filter_column: '',
      filter_value: '',
    },
  })
  const datasets = useQuery({
    queryKey: keys.datasets(workspaceId),
    queryFn: () => listDatasets(workspaceId),
  })
  const datasetId = form.watch('dataset_id')
  const detail = useQuery({
    queryKey: keys.dataset(workspaceId, datasetId),
    queryFn: () => getDataset(workspaceId, datasetId),
    enabled: datasetId !== '',
  })
  const columnOptions = (detail.data?.columns ?? []).map((c) => ({ value: c.name, label: c.name }))
  const firstColumn = columnOptions[0]?.value ?? ''

  useEffect(() => {
    if (datasetId === '' && datasets.data?.[0] !== undefined)
      form.setValue('dataset_id', datasets.data[0].id)
  }, [datasets.data, datasetId, form])
  useEffect(() => {
    form.setValue('column', firstColumn)
    form.setValue('filter_column', '')
  }, [firstColumn, form])

  const create = useMutation({
    mutationFn: (v: MetricValues) => defineMetric(workspaceId, v),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: keys.metrics(workspaceId) })
      form.setValue('name', '')
      form.setValue('filter_value', '')
    },
  })
  const { errors } = form.formState

  if (datasets.data?.length === 0) {
    return (
      <Panel title={t('metrics.newTitle')}>
        <EmptyState title={t('metrics.needDataset')} detail={t('datasets.emptyDetail')} />
      </Panel>
    )
  }

  return (
    <Panel title={t('metrics.newTitle')}>
      <form onSubmit={form.handleSubmit((v) => create.mutate(v))} className="grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('common.name')}
            error={errors.name?.message}
            {...form.register('name')}
          />
          <SelectField
            label={t('metrics.dataset')}
            error={errors.dataset_id?.message}
            options={(datasets.data ?? []).map((d) => ({ value: d.id, label: d.name }))}
            {...form.register('dataset_id')}
          />
          <SelectField
            label={t('metrics.aggregation')}
            options={AGGREGATIONS.map((a) => ({ value: a, label: t(`metrics.agg.${a}`) }))}
            {...form.register('aggregation')}
          />
          <SelectField
            label={t('metrics.column')}
            options={columnOptions}
            {...form.register('column')}
          />
          <SelectField
            label={t('metrics.filterColumn')}
            options={[{ value: '', label: t('metrics.noFilter') }, ...columnOptions]}
            {...form.register('filter_column')}
          />
          <TextField label={t('metrics.filterValue')} {...form.register('filter_value')} />
        </div>
        <ErrorBanner error={create.error} />
        <Button type="submit" disabled={create.isPending} className="w-fit">
          {t('common.create')}
        </Button>
      </form>
    </Panel>
  )
}
