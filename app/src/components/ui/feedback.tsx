import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api/client.ts'
import { QuotaDenialNotice, parseQuotaProblem } from '../../features/usage-management/index.ts'
import { Skeleton } from './skeleton.tsx'

export function ErrorBanner({ error }: { error: unknown }) {
  if (error === null || error === undefined || error === '') return null
  if (error instanceof ApiError) {
    const quota = parseQuotaProblem(error.body)
    if (quota !== null) return <QuotaDenialNotice problem={quota} />
    return (
      <p role="alert" className="d-alert">
        {error.message} [{error.status}]
      </p>
    )
  }
  return (
    <p role="alert" className="d-alert">
      {error instanceof Error ? error.message : String(error)}
    </p>
  )
}

export function LoadingLine() {
  const { t } = useTranslation()
  return (
    <div role="status" className="grid gap-2">
      <span className="sr-only">{t('common.loading')}</span>
      <Skeleton height={16} width="62%" />
      <Skeleton height={16} width="86%" />
      <Skeleton height={16} width="44%" />
    </div>
  )
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div
      className="rounded-2xl border border-dashed p-6 text-center"
      style={{ borderColor: 'var(--d-line)' }}
    >
      <p className="m-0 text-sm font-semibold">{title}</p>
      <p className="d-muted mt-1 mb-0 text-xs">{detail}</p>
    </div>
  )
}
