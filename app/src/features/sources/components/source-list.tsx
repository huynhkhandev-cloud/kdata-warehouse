import { useTranslation } from 'react-i18next'
import { AnimatedIcon } from '../../landing/components/animated-icon.tsx'
import type { CatalogSource } from '../types/source.types.ts'
import { AppIcon } from './app-icon.tsx'

export interface SourceUsage {
  readonly tables: number
  readonly rows: number
}

interface SourceListProps {
  readonly sources: readonly CatalogSource[]
  readonly usage: Readonly<Record<string, SourceUsage>>
  readonly busyId: string | null
  readonly onTest: (source: CatalogSource) => void
  readonly onReconnect: (source: CatalogSource) => void
  readonly onDisable: (source: CatalogSource) => void
}

export function SourceList({
  sources,
  usage,
  busyId,
  onTest,
  onReconnect,
  onDisable,
}: SourceListProps) {
  const { t, i18n } = useTranslation()
  const needsAttention = sources.filter((s) => s.status === 'needs_attention')
  const fmt = new Intl.NumberFormat(i18n.language)

  return (
    <div className="grid gap-4">
      {needsAttention.length > 0 ? (
        <div role="alert" className="src-alert">
          <AnimatedIcon name="alertTriangle" size={18} strokeColor="#d97706" />
          <span className="min-w-0 flex-1">
            {t('sources.attentionBanner', { count: needsAttention.length })}
          </span>
          <button
            type="button"
            onClick={() => onReconnect(needsAttention[0]!)}
            className="d-btn d-btn-primary shrink-0 text-xs"
          >
            {t('sources.reconnect')}
          </button>
        </div>
      ) : null}

      <ul className="src-rows">
        {sources.map((src) => {
          const isBusy = busyId === src.id
          const u = usage[src.id] ?? { tables: 0, rows: 0 }
          const state = src.status === 'active' ? 'connected' : src.status
          return (
            <li key={src.id} className="src-row" data-state={state}>
              <AppIcon id={src.connector_id || src.kind} />
              <div className="src-main">
                <strong className="src-name">{src.name}</strong>
                <span className="src-sub">
                  <span className="src-status">{t(`sources.status.${src.status}`)}</span>
                  <i aria-hidden="true">·</i>
                  {t('sources.loadSummary', {
                    tables: fmt.format(u.tables),
                    rows: fmt.format(u.rows),
                  })}
                  <i aria-hidden="true">·</i>
                  <AnimatedIcon name="lock" size={12} />
                  {t('sources.secretSet')}
                </span>
                {src.last_error_message ? (
                  <span className="src-error">{src.last_error_message}</span>
                ) : null}
              </div>
              <div className="src-actions">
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
            </li>
          )
        })}
      </ul>
    </div>
  )
}
