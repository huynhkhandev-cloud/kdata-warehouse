import { useTranslation } from 'react-i18next'
import { AnimatedIcon } from '../../landing/components/animated-icon.tsx'
import type { CatalogSource } from '../types/source.types.ts'

const STATUS_STYLE: Record<CatalogSource['status'], string> = {
  connected: 'bg-[#059669]/12 text-[#047857] border-[#059669]/30 dark:text-[#6ee7b7]',
  active: 'bg-[#059669]/12 text-[#047857] border-[#059669]/30 dark:text-[#6ee7b7]',
  needs_attention: 'bg-[#d97706]/14 text-[#b45309] border-[#d97706]/35 dark:text-[#fcd34d]',
  disabled: 'bg-slate-500/12 text-slate-600 border-slate-500/25 dark:text-slate-300',
}

interface SourceListProps {
  readonly sources: readonly CatalogSource[]
  readonly busyId: string | null
  readonly onAdd: () => void
  readonly onTest: (source: CatalogSource) => void
  readonly onReconnect: (source: CatalogSource) => void
  readonly onDisable: (source: CatalogSource) => void
}

export function SourceList({
  sources,
  busyId,
  onAdd,
  onTest,
  onReconnect,
  onDisable,
}: SourceListProps) {
  const { t } = useTranslation()
  const needsAttention = sources.filter((s) => s.status === 'needs_attention')

  if (sources.length === 0) {
    return (
      <section className="d-card grid justify-items-center gap-4 px-6 py-14 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-[var(--d-accent)]/12 text-[var(--d-accent)]">
          <AnimatedIcon name="database" size={26} />
        </span>
        <div className="max-w-md space-y-1.5">
          <h2 className="m-0 text-lg font-bold">{t('sources.emptyTitle')}</h2>
          <p className="d-muted m-0 text-sm">{t('sources.emptyDetail')}</p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="d-btn d-btn-primary inline-flex items-center gap-2"
        >
          <AnimatedIcon name="arrowRight" size={16} strokeColor="#ffffff" />
          <span>{t('sources.addSource')}</span>
        </button>
      </section>
    )
  }

  return (
    <div className="grid gap-4">
      {needsAttention.length > 0 ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d97706]/35 bg-[#d97706]/10 px-4 py-3 text-sm"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AnimatedIcon name="alertTriangle" size={18} strokeColor="#d97706" />
            <span className="min-w-0">
              {t('sources.attentionBanner', { count: needsAttention.length })}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onReconnect(needsAttention[0]!)}
            className="d-btn d-btn-primary shrink-0 text-xs"
          >
            {t('sources.reconnect')}
          </button>
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {sources.map((src) => {
          const isBusy = busyId === src.id
          return (
            <article key={src.id} className="d-card flex min-w-0 flex-col gap-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="m-0 truncate text-base font-bold">{src.name}</h3>
                  <p className="d-muted m-0 mt-0.5 text-xs uppercase tracking-wide">
                    {src.connector_id || src.kind}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[src.status]}`}
                >
                  {t(`sources.status.${src.status}`)}
                </span>
              </div>

              <div className="d-muted flex items-center gap-2 text-xs">
                <AnimatedIcon name="lock" size={14} />
                <span>{t('sources.secretSet')}</span>
              </div>

              {src.last_error_message ? (
                <p className="m-0 rounded-xl border border-[#d97706]/30 bg-[#d97706]/8 px-3 py-2 text-xs">
                  {src.last_error_message}
                </p>
              ) : null}

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                {src.status === 'needs_attention' ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onReconnect(src)}
                    className="d-btn d-btn-primary text-xs"
                  >
                    {t('sources.reconnect')}
                  </button>
                ) : null}
                {src.status !== 'disabled' ? (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onTest(src)}
                      className="d-btn d-btn-quiet text-xs"
                    >
                      {t('sources.test')}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDisable(src)}
                      className="d-btn d-btn-quiet text-xs"
                    >
                      {t('sources.disable')}
                    </button>
                  </>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
