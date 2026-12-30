import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export interface TableChoice {
  readonly id: string
  readonly label: string
  readonly note: string
  readonly tone?: 'bad' | 'good'
}

interface TablePickerProps {
  readonly choices: readonly TableChoice[]
  readonly picked: readonly string[]
  readonly disabled: boolean
  readonly onChange: (next: readonly string[]) => void
}

const SEARCH_FROM = 7

/** Tick as many tables as you like; "select all" follows what the search shows. */
export function TablePicker({ choices, picked, disabled, onChange }: TablePickerProps) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const shown = choices.filter((c) => c.label.toLowerCase().includes(needle))
  const chosen = new Set(picked)
  const allShownPicked = shown.length > 0 && shown.every((c) => chosen.has(c.id))

  const toggle = (id: string) =>
    onChange(chosen.has(id) ? picked.filter((p) => p !== id) : [...picked, id])

  const toggleAll = () => {
    const ids = new Set(shown.map((c) => c.id))
    onChange(
      allShownPicked
        ? picked.filter((p) => !ids.has(p))
        : [...picked, ...shown.filter((c) => !chosen.has(c.id)).map((c) => c.id)],
    )
  }

  return (
    <>
      {choices.length >= SEARCH_FROM ? (
        <input
          type="search"
          className="wz-search"
          aria-label={t('sources.wizard.tables.search')}
          placeholder={t('sources.wizard.tables.search')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      ) : null}
      <div className="wz-pickbar">
        <span aria-live="polite">
          {t('sources.wizard.tables.count', { n: picked.length, total: choices.length })}
        </span>
        <button
          type="button"
          className="src-link"
          disabled={disabled || shown.length === 0}
          onClick={toggleAll}
        >
          {t(allShownPicked ? 'sources.wizard.tables.none' : 'sources.wizard.tables.all')}
        </button>
      </div>
      {shown.length === 0 ? (
        <p className="wz-hint">{t('sources.wizard.tables.noMatch')}</p>
      ) : (
        <div className="wz-group wz-scroll">
          {shown.map((c) => (
            <label key={c.id} className="wz-choice">
              <input
                type="checkbox"
                disabled={disabled}
                checked={chosen.has(c.id)}
                onChange={() => toggle(c.id)}
              />
              <span>{c.label}</span>
              {c.note ? <small data-tone={c.tone}>{c.note}</small> : null}
            </label>
          ))}
        </div>
      )}
    </>
  )
}
