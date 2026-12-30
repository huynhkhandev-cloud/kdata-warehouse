import { useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { parsePostgresUrl, type PostgresFormValues } from '../../schemas/source.schema.ts'

export interface PostgresDraft {
  readonly host: string
  readonly port: string
  readonly database: string
  readonly username: string
  readonly password: string
  readonly ssl_mode: PostgresFormValues['ssl_mode']
}

const SECURITY: readonly PostgresDraft['ssl_mode'][] = ['require', 'verify-full', 'disable']

type TextField = 'host' | 'database' | 'username' | 'password'

const ROWS: readonly { readonly key: TextField; readonly placeholder?: string }[] = [
  { key: 'host', placeholder: 'db.congty.vn' },
  { key: 'database', placeholder: 'sales' },
  { key: 'username' },
  { key: 'password' },
]

interface PostgresFieldsProps {
  readonly value: PostgresDraft
  readonly onChange: (next: PostgresDraft) => void
  /** Returns false when the link cannot be read. */
  readonly onPasteLink: (link: string) => boolean
}

export function PostgresFields({ value, onChange, onPasteLink }: PostgresFieldsProps) {
  const { t } = useTranslation()
  const [link, setLink] = useState('')
  const [filled, setFilled] = useState(false)

  const fill = (text: string) => {
    const ok = onPasteLink(text)
    setFilled(ok)
    if (ok) setLink('')
  }
  const fillOnEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    fill(link)
  }
  // A whole link pasted into the link box or the address box fills every field at once.
  const fillOnPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text')
    if (!parsePostgresUrl(text)) return
    e.preventDefault()
    fill(text)
  }

  return (
    <>
      <div className="wz-link">
        {/* A connection link carries the password, so it is masked like one. */}
        <input
          type="password"
          autoComplete="off"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={fillOnEnter}
          onPaste={fillOnPaste}
          placeholder={t('sources.wizard.linkPlaceholder')}
          aria-label={t('sources.wizard.connStringLabel')}
        />
        {link ? (
          <button type="button" className="src-link" onClick={() => fill(link)}>
            {t('sources.wizard.parseConnString')}
          </button>
        ) : null}
      </div>
      {filled ? (
        <p className="wz-hint" role="status">
          {t('sources.wizard.linkFilled')}
        </p>
      ) : null}

      <div className="wz-group">
        {ROWS.map(({ key, placeholder }) => (
          <label key={key} className="wz-row">
            <span>{t(`sources.wizard.${key}`)}</span>
            <input
              type={key === 'password' ? 'password' : 'text'}
              autoComplete={key === 'password' ? 'new-password' : 'off'}
              spellCheck={false}
              value={value[key]}
              placeholder={placeholder}
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
              onPaste={key === 'host' ? fillOnPaste : undefined}
            />
          </label>
        ))}
      </div>
      <p className="wz-hint">{t('sources.wizard.serverHint')}</p>

      <details className="wz-more">
        <summary>{t('sources.wizard.advanced')}</summary>
        <div className="wz-group">
          <label className="wz-row">
            <span>{t('sources.wizard.port')}</span>
            <input
              inputMode="numeric"
              value={value.port}
              onChange={(e) => onChange({ ...value, port: e.target.value })}
            />
          </label>
        </div>
        <fieldset className="wz-group">
          <legend>{t('sources.wizard.sslMode')}</legend>
          {SECURITY.map((mode) => (
            <label key={mode} className="wz-choice">
              <input
                type="radio"
                name="ssl-mode"
                checked={value.ssl_mode === mode}
                onChange={() => onChange({ ...value, ssl_mode: mode })}
              />
              <span>{t(`sources.wizard.security.${mode}`)}</span>
            </label>
          ))}
        </fieldset>
      </details>
    </>
  )
}
