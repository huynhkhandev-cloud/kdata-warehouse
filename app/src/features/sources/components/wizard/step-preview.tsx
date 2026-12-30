import { useTranslation } from 'react-i18next'
import type { PreviewResult } from '../../types/source.types.ts'
import { HeaderRowGrid } from '../header-row-grid.tsx'
import { WizardNav } from './wizard-frame.tsx'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Long ids and markup are shortened for reading; the full value stays on hover. */
function PreviewCell({ value }: { readonly value: string }) {
  if (value === '') return <td className="wz-empty">—</td>
  const plain = value.replace(/<\/?[a-z][^>]*>/gi, ' ').replace(/\s+/g, ' ')
  if (UUID.test(value)) {
    return (
      <td className="wz-id" title={value}>
        {value.slice(0, 8)}…
      </td>
    )
  }
  return (
    <td title={value.length > 40 ? value.slice(0, 500) : undefined}>
      <span>{plain}</span>
    </td>
  )
}

interface StepPreviewProps {
  readonly preview: PreviewResult | null
  readonly isSheet: boolean
  readonly headerRow: number
  readonly onPickHeader: (row: number) => void
  readonly onBack: () => void
  readonly onNext: () => void
}

export function StepPreview({
  preview,
  isSheet,
  headerRow,
  onPickHeader,
  onBack,
  onNext,
}: StepPreviewProps) {
  const { t } = useTranslation()
  const rows = preview?.rows ?? []

  return (
    <>
      <p className="wz-hint">
        {t(isSheet && preview ? 'sources.wizard.map.headerHint' : 'sources.wizard.previewLimit')}
      </p>
      {preview && preview.warnings.length > 0 ? (
        <div className="wz-note" data-tone="warn">
          {preview.warnings.join(' ')}
        </div>
      ) : null}
      {isSheet && rows.length > 0 ? (
        <HeaderRowGrid grid={rows} headerRow={headerRow} onPick={onPickHeader} />
      ) : !preview || rows.length === 0 ? (
        <p className="wz-hint">{t('sources.wizard.previewEmpty')}</p>
      ) : (
        <div className="wz-table">
          <table>
            <thead>
              <tr>
                <th aria-hidden="true">#</th>
                {preview.columns.map((c) => (
                  <th key={c.name}>
                    {c.name}
                    <small>
                      {t(`sources.wizard.map.types.${c.type_name}`, { defaultValue: '' })}
                    </small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 50).map((row, r) => (
                <tr key={r}>
                  <td className="wz-num">{r + 1}</td>
                  {row.map((cell, c) => (
                    <PreviewCell key={c} value={cell} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <WizardNav onBack={onBack} onNext={onNext} nextLabel={t('sources.wizard.next')} />
    </>
  )
}
