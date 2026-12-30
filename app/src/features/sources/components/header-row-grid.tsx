import { useTranslation } from 'react-i18next'

interface HeaderRowGridProps {
  readonly grid: readonly (readonly string[])[]
  readonly headerRow: number
  readonly onPick: (row: number) => void
}

export function HeaderRowGrid({ grid, headerRow, onPick }: HeaderRowGridProps) {
  const { t } = useTranslation()
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--d-line)]">
      <table className="w-full border-collapse text-left text-xs">
        <tbody>
          {grid.slice(0, 30).map((row, r) => {
            const active = r + 1 === headerRow
            return (
              <tr
                key={r}
                className={`border-b border-[var(--d-line)] last:border-0 ${active ? 'bg-[var(--d-accent)]/10 font-semibold' : ''}`}
              >
                <td className="px-3 py-1.5">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPick(r + 1)}
                    className="d-btn d-btn-quiet px-2 py-0.5 text-[11px] whitespace-nowrap"
                  >
                    {active ? t('sources.wizard.map.headerRow', { n: r + 1 }) : `#${r + 1}`}
                  </button>
                </td>
                {row.map((cell, c) => (
                  <td key={c} className="px-3 py-1.5 whitespace-nowrap">
                    {cell}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
