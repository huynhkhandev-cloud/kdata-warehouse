import { useTranslation } from 'react-i18next'
import type { DraftColumn } from '../types/source.types.ts'
import { TypeSelect } from './type-select.tsx'

interface ColumnMapperProps {
  readonly columns: readonly DraftColumn[]
  readonly onChange: (next: readonly DraftColumn[]) => void
}

export function ColumnMapper({ columns, onChange }: ColumnMapperProps) {
  const { t } = useTranslation()
  const patch = (idx: number, part: Partial<DraftColumn>) =>
    onChange(columns.map((c, i) => (i === idx ? { ...c, ...part } : c)))

  return (
    <ul className="wz-cols">
      {columns.map((c, i) => (
        <li key={i} data-off={!c.included}>
          <input
            type="checkbox"
            className="wz-tick"
            checked={c.included}
            aria-label={`${t('sources.wizard.map.include')} ${c.sourceName}`}
            onChange={(e) => patch(i, { included: e.target.checked })}
          />
          <label className="wz-col-name">
            <small>{c.sourceName || '—'}</small>
            <input
              value={c.targetName}
              disabled={!c.included}
              aria-label={`${t('sources.wizard.map.rename')} ${c.sourceName}`}
              onChange={(e) => patch(i, { targetName: e.target.value })}
            />
          </label>
          <TypeSelect
            value={c.typeName}
            disabled={!c.included}
            label={`${t('sources.wizard.map.type')} ${c.sourceName}`}
            onChange={(typeName) => patch(i, { typeName })}
          />
          <label className="wz-switch">
            <input
              type="checkbox"
              role="switch"
              checked={c.sensitive}
              disabled={!c.included}
              aria-label={`${t('sources.wizard.map.sensitive')} ${c.sourceName}`}
              onChange={(e) => patch(i, { sensitive: e.target.checked })}
            />
            <span>{t('sources.wizard.map.sensitive')}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}
