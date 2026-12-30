import { useTranslation } from 'react-i18next'
import type { ColumnType, DraftColumn } from '../types/source.types.ts'

const TYPES: readonly ColumnType[] = ['text', 'integer', 'decimal', 'boolean', 'timestamp']

interface ColumnMapperProps {
  readonly columns: readonly DraftColumn[]
  readonly onChange: (next: readonly DraftColumn[]) => void
}

export function ColumnMapper({ columns, onChange }: ColumnMapperProps) {
  const { t } = useTranslation()
  const patch = (idx: number, part: Partial<DraftColumn>) =>
    onChange(columns.map((c, i) => (i === idx ? { ...c, ...part } : c)))

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--d-line)]">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-[var(--d-line)]">
            <th className="px-3 py-2">{t('sources.wizard.map.include')}</th>
            <th className="px-3 py-2">{t('sources.wizard.map.original')}</th>
            <th className="px-3 py-2">{t('sources.wizard.map.rename')}</th>
            <th className="px-3 py-2">{t('sources.wizard.map.type')}</th>
            <th className="px-3 py-2">{t('sources.wizard.map.sensitive')}</th>
          </tr>
        </thead>
        <tbody>
          {columns.map((c, i) => (
            <tr key={i} className="border-b border-[var(--d-line)] last:border-0">
              <td className="px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={c.included}
                  aria-label={t('sources.wizard.map.include')}
                  onChange={(e) => patch(i, { included: e.target.checked })}
                />
              </td>
              <td className="d-muted px-3 py-1.5 whitespace-nowrap">{c.sourceName || '—'}</td>
              <td className="px-3 py-1.5">
                <input
                  value={c.targetName}
                  disabled={!c.included}
                  onChange={(e) => patch(i, { targetName: e.target.value })}
                  className="d-input w-full min-w-32"
                />
              </td>
              <td className="px-3 py-1.5">
                <select
                  value={c.typeName}
                  disabled={!c.included}
                  onChange={(e) => patch(i, { typeName: e.target.value as ColumnType })}
                  className="d-input"
                >
                  {TYPES.map((ty) => (
                    <option key={ty} value={ty}>
                      {t(`sources.wizard.map.types.${ty}`)}
                    </option>
                  ))}
                </select>
              </td>
              <td className="px-3 py-1.5">
                <input
                  type="checkbox"
                  checked={c.sensitive}
                  disabled={!c.included}
                  aria-label={t('sources.wizard.map.sensitive')}
                  onChange={(e) => patch(i, { sensitive: e.target.checked })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
