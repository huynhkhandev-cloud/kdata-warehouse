import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../styles/wizard.css'
import { pgConfigJson, pgDraftFromConfig, pgDraftFromLink } from '../lib/pg-draft.ts'
import { isForbiddenHost } from '../schemas/source.schema.ts'
import { updateSource } from '../services/sources.service.ts'
import type { CatalogSource } from '../types/source.types.ts'
import { PostgresFields } from './wizard/postgres-fields.tsx'

interface SourceEditorProps {
  readonly workspaceId: string
  readonly source: CatalogSource
  readonly onClose: () => void
  /** `connectionChanged` asks the caller to test the new connection. */
  readonly onSaved: (connectionChanged: boolean) => void
}

export function SourceEditor({ workspaceId, source, onClose, onSaved }: SourceEditorProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(source.name)
  const [reconnect, setReconnect] = useState(false)
  const [pg, setPg] = useState(() => pgDraftFromConfig(source.config_json))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isPostgres = (source.connector_id || source.kind) === 'postgres'

  const pasteLink = (link: string): boolean => {
    const next = pgDraftFromLink(pg, link)
    setError(next ? null : t('sources.wizard.linkInvalid'))
    if (next) setPg(next)
    return next !== null
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim()) return setError(t('sources.errors.required'))
    if (reconnect) {
      const missing = [pg.host, pg.database, pg.username].some((v) => !v.trim())
      if (missing || !pg.password) return setError(t('sources.edit.needAll'))
      if (isForbiddenHost(pg.host)) return setError(t('sources.errors.ssrf'))
    }
    setBusy(true)
    setError(null)
    try {
      await updateSource(workspaceId, source.id, {
        name: name.trim(),
        ...(reconnect ? { config_json: pgConfigJson(pg), secret: pg.password } : {}),
      })
      onSaved(reconnect)
    } catch {
      setError(t('sources.edit.failed'))
      setBusy(false)
    }
  }

  return (
    <form className="wz-form src-panel" onSubmit={(e) => void submit(e)} noValidate>
      <div className="wz-group">
        <label className="wz-row">
          <span>{t('sources.wizard.sourceName')}</span>
          <input value={name} autoFocus onChange={(e) => setName(e.target.value)} />
        </label>
      </div>

      {isPostgres ? (
        <>
          <button
            type="button"
            className="src-link src-panel-toggle"
            aria-expanded={reconnect}
            onClick={() => setReconnect(!reconnect)}
          >
            {t(reconnect ? 'sources.edit.keepConnection' : 'sources.edit.changeConnection')}
          </button>
          {reconnect ? (
            <PostgresFields value={pg} onChange={setPg} onPasteLink={pasteLink} />
          ) : null}
        </>
      ) : null}

      {error ? (
        <p className="wz-note" data-tone="bad" role="alert">
          {error}
        </p>
      ) : null}

      <div className="src-panel-actions">
        <button type="button" className="d-btn d-btn-quiet text-xs" onClick={onClose}>
          {t('sources.edit.cancel')}
        </button>
        <button type="submit" className="d-btn d-btn-primary text-xs" disabled={busy}>
          {t('sources.edit.save')}
        </button>
      </div>
    </form>
  )
}
