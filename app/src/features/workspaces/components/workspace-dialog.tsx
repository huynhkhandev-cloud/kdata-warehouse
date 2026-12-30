import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { Button } from '../../../components/ui/button.tsx'
import { ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { TextField } from '../../../components/ui/text-field.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { slugFromName, workspaceSchema, type WorkspaceValues } from '../schemas/workspace.schema.ts'
import { createWorkspace, listWorkspaces } from '../services/workspaces.service.ts'

interface WorkspaceDialogProps {
  /** Present when the user may leave without choosing (they already have a workspace open). */
  readonly onClose?: () => void
}

/** Modal to pick an existing workspace or create a new one. */
export function WorkspaceDialog({ onClose }: WorkspaceDialogProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { select } = useWorkspace()
  const open = (id: string) => {
    select(id)
    navigate('/app')
  }
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useQuery({ queryKey: keys.workspaces, queryFn: listWorkspaces })
  const schema = useMemo(() => workspaceSchema(t), [t])
  const form = useForm<WorkspaceValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', slug: '' },
  })
  const create = useMutation({
    mutationFn: (v: WorkspaceValues) => createWorkspace(v.name, v.slug),
    onSuccess: async (created) => {
      await client.invalidateQueries({ queryKey: keys.workspaces })
      open(created.id)
    },
  })
  const { errors, dirtyFields } = form.formState
  const nameField = form.register('name')
  const workspaces = list.data ?? []

  useEffect(() => {
    const el = dialog.current
    if (el !== null && !el.open) el.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="workspace-dialog-title"
      className="d-card m-auto w-[min(32rem,calc(100vw-2rem))] p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      onCancel={(e) => {
        if (onClose === undefined) e.preventDefault()
        else onClose()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose?.()
      }}
    >
      <div className="grid max-h-[85dvh] gap-5 overflow-y-auto p-6">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 id="workspace-dialog-title" className="m-0 text-lg font-semibold">
              {workspaces.length > 0 ? t('workspaces.title') : t('workspaces.createTitle')}
            </h2>
            <p className="d-muted mt-1 mb-0 text-xs">
              {workspaces.length > 0 ? t('workspaces.pickDetail') : t('workspaces.emptyDetail')}
            </p>
          </div>
          {onClose === undefined ? null : (
            <Button tone="quiet" aria-label={t('common.close')} onClick={onClose}>
              ×
            </Button>
          )}
        </header>

        {list.isPending ? <LoadingLine /> : null}
        <ErrorBanner error={list.error} />

        {workspaces.length > 0 ? (
          <ul className="m-0 grid list-none gap-2 p-0">
            {workspaces.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  onClick={() => open(w.id)}
                  className="d-row flex items-center justify-between px-4 py-3 no-underline transition-transform hover:translate-x-1 w-full cursor-pointer text-left"
                >
                  <span className="text-sm font-semibold">{w.name}</span>
                  <span className="d-muted text-xs">
                    {w.slug} · {w.status}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {list.isPending ? null : (
          <form
            onSubmit={form.handleSubmit((v) => create.mutate(v))}
            className="grid gap-4"
            noValidate
          >
            {workspaces.length > 0 ? (
              <h3 className="m-0 text-sm font-semibold">{t('workspaces.createTitle')}</h3>
            ) : null}
            <TextField
              label={t('common.name')}
              error={errors.name?.message}
              {...nameField}
              onChange={(e) => {
                void nameField.onChange(e)
                if (dirtyFields.slug !== true) form.setValue('slug', slugFromName(e.target.value))
              }}
            />
            <TextField
              label={t('workspaces.slug')}
              hint={t('workspaces.slugHint')}
              error={errors.slug?.message}
              {...form.register('slug')}
            />
            <ErrorBanner error={create.error} />
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? t('workspaces.creating') : t('common.create')}
            </Button>
          </form>
        )}
      </div>
    </dialog>
  )
}
