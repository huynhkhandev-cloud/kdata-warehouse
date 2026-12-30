import { useTranslation } from 'react-i18next'
import type { DiscoveredObject, OptionItem } from '../../types/source.types.ts'
import { tableLabel } from '../../lib/sync-tables.ts'
import { TablePicker } from '../table-picker.tsx'
import { WizardNav } from './wizard-frame.tsx'

interface StepPickProps {
  readonly fields: readonly string[]
  readonly optionLists: Readonly<Record<string, readonly OptionItem[]>>
  readonly choices: Readonly<Record<string, string>>
  readonly onChoices: (next: Readonly<Record<string, string>>) => void
  readonly onBack: () => void
  readonly onNext: () => void
}

/** Accounts and spreadsheets are picked from what the provider returns, never typed. */
export function StepPick({
  fields,
  optionLists,
  choices,
  onChoices,
  onBack,
  onNext,
}: StepPickProps) {
  const { t } = useTranslation()
  return (
    <>
      {fields.map((f) => (
        <fieldset key={f} className="wz-group wz-scroll">
          <legend>{t(`sources.wizard.pick.${f}`)}</legend>
          {(optionLists[f] ?? []).map((o) => (
            <label key={o.value} className="wz-choice">
              <input
                type="radio"
                name={f}
                checked={choices[f] === o.value}
                onChange={() => onChoices({ ...choices, [f]: o.value })}
              />
              <span>{o.label}</span>
              {o.hint ? <small>{o.hint}</small> : null}
            </label>
          ))}
          {(optionLists[f] ?? []).length === 0 ? (
            <p className="wz-hint">{t('sources.wizard.pick.empty')}</p>
          ) : null}
        </fieldset>
      ))}
      <WizardNav
        onBack={onBack}
        onNext={onNext}
        nextDisabled={fields.some((f) => !choices[f])}
        nextLabel={t('sources.wizard.next')}
      />
    </>
  )
}

interface StepObjectsProps {
  readonly objects: readonly DiscoveredObject[]
  readonly picked: readonly string[]
  readonly onPick: (ids: readonly string[]) => void
  readonly busy: boolean
  readonly onReload: () => void
  readonly onBack: () => void
  readonly onNext: () => void
}

export function StepObjects({
  objects,
  picked,
  onPick,
  busy,
  onReload,
  onBack,
  onNext,
}: StepObjectsProps) {
  const { t } = useTranslation()
  return (
    <>
      {objects.length === 0 ? (
        <p className="wz-hint">
          {t(busy ? 'sources.wizard.loadingTables' : 'sources.wizard.discoverEmpty')}
        </p>
      ) : (
        <TablePicker
          choices={objects.map((obj) => ({
            id: obj.id,
            label: tableLabel(obj),
            note:
              obj.columns.length > 0
                ? t('sources.wizard.columnCount', { n: obj.columns.length })
                : '',
          }))}
          picked={picked}
          disabled={busy}
          onChange={onPick}
        />
      )}
      <p className="wz-hint">
        <button type="button" className="src-link" disabled={busy} onClick={onReload}>
          {t('sources.wizard.reload')}
        </button>
      </p>
      <WizardNav
        onBack={onBack}
        onNext={onNext}
        nextDisabled={busy || picked.length === 0}
        nextLabel={
          picked.length > 1
            ? t('sources.wizard.tables.next', { n: picked.length })
            : t('sources.wizard.next')
        }
      />
    </>
  )
}
