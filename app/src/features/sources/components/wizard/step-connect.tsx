import type { DragEvent, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { ConnectorSpec } from '../../types/source.types.ts'
import { PostgresFields, type PostgresDraft } from './postgres-fields.tsx'
import { WizardNav } from './wizard-frame.tsx'

interface StepConnectProps {
  readonly connector: ConnectorSpec
  readonly name: string
  readonly onName: (name: string) => void
  readonly pg: PostgresDraft
  readonly onPg: (next: PostgresDraft) => void
  readonly onPasteLink: (link: string) => boolean
  readonly onKeyFile: (file: File) => void
  readonly onSignIn: () => void
  readonly busy: boolean
  readonly onBack: () => void
  readonly onSubmit: () => void
}

export function StepConnect({
  connector,
  name,
  onName,
  pg,
  onPg,
  onPasteLink,
  onKeyFile,
  onSignIn,
  busy,
  onBack,
  onSubmit,
}: StepConnectProps) {
  const { t } = useTranslation()

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSubmit()
  }
  const drop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) onKeyFile(file)
  }

  return (
    <form className="wz-form" onSubmit={submit} noValidate>
      {connector.id === 'postgres' ? (
        <PostgresFields value={pg} onChange={onPg} onPasteLink={onPasteLink} />
      ) : null}

      {connector.id === 'firebase' ? (
        <>
          <label className="wz-drop" onDragOver={(e) => e.preventDefault()} onDrop={drop}>
            <strong>{t('sources.wizard.firebaseDrop')}</strong>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) onKeyFile(file)
              }}
            />
          </label>
          <details className="wz-more">
            <summary>{t('sources.wizard.keyHelp')}</summary>
            <ol className="wz-guide">
              {t('sources.wizard.keySteps')
                .split('|')
                .map((line) => (
                  <li key={line}>{line}</li>
                ))}
            </ol>
          </details>
        </>
      ) : null}

      {connector.connection_method === 'oauth' ? (
        <div className="wz-signin">
          <button type="button" className="wz-provider" disabled={busy} onClick={onSignIn}>
            {t('sources.wizard.oauthBtn', { provider: connector.display_name })}
          </button>
          <p className="wz-hint">{t('sources.wizard.oauthHint')}</p>
        </div>
      ) : null}

      <div className="wz-group">
        <label className="wz-row">
          <span>{t('sources.wizard.sourceName')}</span>
          <input value={name} onChange={(e) => onName(e.target.value)} />
        </label>
      </div>

      <WizardNav onBack={onBack} nextDisabled={busy} nextLabel={t('sources.wizard.testBtn')} />
    </form>
  )
}
