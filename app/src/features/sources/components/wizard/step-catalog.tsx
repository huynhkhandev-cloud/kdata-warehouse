import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ConnectorSpec } from '../../types/source.types.ts'
import { AppIcon } from '../app-icon.tsx'

interface StepCatalogProps {
  readonly connectors: readonly ConnectorSpec[]
  readonly onChoose: (connector: ConnectorSpec) => void
}

export function StepCatalog({ connectors, onChoose }: StepCatalogProps) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const needle = search.trim().toLowerCase()
  const filtered = connectors.filter((c) =>
    [c.display_name, c.id, c.category].some((v) => v.toLowerCase().includes(needle)),
  )

  return (
    <>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t('sources.wizard.searchPlaceholder')}
        aria-label={t('sources.wizard.searchPlaceholder')}
        className="wz-search"
      />
      <div className="wz-apps">
        {filtered.map((c) => (
          <button key={c.id} type="button" className="wz-app" onClick={() => onChoose(c)}>
            <AppIcon id={c.id} />
            <span className="wz-app-name">{c.display_name}</span>
            <span className="wz-app-about">
              {t(`sources.about.${c.id}`, { defaultValue: c.description })}
            </span>
          </button>
        ))}
      </div>
    </>
  )
}
