import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import plusCircle from 'react-useanimations/lib/plusCircle'
import trash2 from 'react-useanimations/lib/trash2'
import { Button } from '../../../components/ui/button.tsx'
import { ErrorBanner } from '../../../components/ui/feedback.tsx'
import { Icon } from '../../../components/ui/icon.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { SelectField } from '../../../components/ui/select-field.tsx'
import { TextField } from '../../../components/ui/text-field.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { COLUMN_TYPES, datasetSchema, type DatasetValues } from '../schemas/dataset.schema.ts'
import { createDataset } from '../services/datasets.service.ts'

export function DatasetCreateForm({
  workspaceId,
  onCreated,
}: {
  workspaceId: string
  onCreated: (id: string) => void
}) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const schema = useMemo(() => datasetSchema(t), [t])
  const form = useForm<DatasetValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      columns: [{ name: '', type_name: 'text', sensitive: false }],
    },
  })
  const columns = useFieldArray({ control: form.control, name: 'columns' })
  const create = useMutation({
    mutationFn: (v: DatasetValues) => createDataset(workspaceId, v),
    onSuccess: async (created) => {
      await client.invalidateQueries({ queryKey: keys.datasets(workspaceId) })
      form.reset()
      onCreated(created.id)
    },
  })
  const { errors } = form.formState
  const typeOptions = COLUMN_TYPES.map((v) => ({ value: v, label: t(`datasets.types.${v}`) }))

  return (
    <Panel title={t('datasets.newTitle')}>
      <form onSubmit={form.handleSubmit((v) => create.mutate(v))} className="grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('common.name')}
            error={errors.name?.message}
            {...form.register('name')}
          />
          <TextField
            label={`${t('datasets.description')} (${t('common.optional')})`}
            {...form.register('description')}
          />
        </div>
        <fieldset className="m-0 grid gap-3 border-0 p-0">
          <legend className="d-label mb-2">{t('common.columns')}</legend>
          {columns.fields.map((field, index) => (
            <div key={field.id} className="grid items-end gap-3 sm:grid-cols-[1fr_9rem_auto_auto]">
              <TextField
                label={t('datasets.columnName')}
                error={errors.columns?.[index]?.name?.message}
                {...form.register(`columns.${index}.name`)}
              />
              <SelectField
                label={t('datasets.type')}
                options={typeOptions}
                {...form.register(`columns.${index}.type_name`)}
              />
              <label className="d-label flex items-center gap-2 pb-2">
                <input type="checkbox" {...form.register(`columns.${index}.sensitive`)} />
                {t('datasets.sensitive')}
              </label>
              <button
                type="button"
                className="d-btn d-btn-quiet"
                aria-label={t('datasets.removeColumn')}
                disabled={columns.fields.length === 1}
                onClick={() => columns.remove(index)}
              >
                <Icon animation={trash2} size={18} />
              </button>
            </div>
          ))}
          {errors.columns?.root?.message === undefined ? null : (
            <p className="d-alert">{errors.columns.root.message}</p>
          )}
          <Button
            tone="quiet"
            className="flex w-fit items-center gap-1"
            onClick={() => columns.append({ name: '', type_name: 'text', sensitive: false })}
          >
            <Icon animation={plusCircle} size={18} />
            {t('datasets.addColumn')}
          </Button>
        </fieldset>
        <ErrorBanner error={create.error} />
        <Button type="submit" disabled={create.isPending} className="w-fit">
          {t('common.create')}
        </Button>
      </form>
    </Panel>
  )
}
