import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { ColumnType } from '../types/source.types.ts'

const TYPES: readonly ColumnType[] = ['text', 'integer', 'decimal', 'boolean', 'timestamp']
const GLYPHS: Record<ColumnType, string> = {
  text: 'Aa',
  integer: '12',
  decimal: '1.5',
  boolean: '✓',
  timestamp: '◷',
}
const MENU_HEIGHT = 232

interface TypeSelectProps {
  readonly value: ColumnType
  readonly disabled: boolean
  readonly label: string
  readonly onChange: (next: ColumnType) => void
}

interface MenuPlace {
  readonly host: Element
  readonly top: number
  readonly left: number
  readonly width: number
}

/** The column type picker. Its menu sits outside the scrolling table so it is never cut off. */
export function TypeSelect({ value, disabled, label, onChange }: TypeSelectProps) {
  const { t } = useTranslation()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<MenuPlace | null>(null)
  const open = place !== null

  const show = () => {
    const el = button.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const below = rect.bottom + 6
    setPlace({
      host: el.closest('.kdata-app') ?? document.body,
      top: below + MENU_HEIGHT > window.innerHeight ? rect.top - MENU_HEIGHT - 6 : below,
      left: rect.left,
      width: Math.max(rect.width, 180),
    })
  }
  const close = () => {
    setPlace(null)
    button.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus()
    // The menu is positioned once, so anything that moves the button closes it.
    const dismiss = (e: Event) => {
      if (e.target instanceof Node && menu.current?.contains(e.target)) return
      if (e.target instanceof Node && button.current?.contains(e.target)) return
      setPlace(null)
    }
    const events = ['pointerdown', 'scroll', 'resize'] as const
    events.forEach((name) => window.addEventListener(name, dismiss, true))
    return () => events.forEach((name) => window.removeEventListener(name, dismiss, true))
  }, [open])

  const onKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault()
      return close()
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])]
    const at = items.findIndex((item) => item === document.activeElement)
    const step = e.key === 'ArrowDown' ? 1 : -1
    items[(at + step + items.length) % items.length]?.focus()
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        className="wz-select"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${t(`sources.wizard.map.types.${value}`)}`}
        onClick={() => (open ? close() : show())}
      >
        <i aria-hidden="true">{GLYPHS[value]}</i>
        <span>{t(`sources.wizard.map.types.${value}`)}</span>
      </button>
      {place
        ? createPortal(
            <div
              ref={menu}
              role="listbox"
              aria-label={label}
              className="wz-menu"
              style={{ top: place.top, left: place.left, width: place.width }}
              onKeyDown={onKeys}
            >
              {TYPES.map((ty) => (
                <button
                  key={ty}
                  type="button"
                  role="option"
                  aria-selected={ty === value}
                  onClick={() => {
                    onChange(ty)
                    close()
                  }}
                >
                  <i aria-hidden="true">{GLYPHS[ty]}</i>
                  <span>{t(`sources.wizard.map.types.${ty}`)}</span>
                </button>
              ))}
            </div>,
            place.host,
          )
        : null}
    </>
  )
}
