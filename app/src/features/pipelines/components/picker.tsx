import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'

export interface PickerOption {
  readonly value: string
  readonly label: string
  readonly hint?: string
}

interface PickerProps {
  readonly label: string
  readonly value: string
  readonly options: readonly PickerOption[]
  readonly placeholder: string
  readonly emptyText: string
  readonly onChange: (next: string) => void
}

interface MenuPlace {
  readonly host: Element
  readonly top: number
  readonly left: number
  readonly width: number
}

const MENU_HEIGHT = 280

/** A choose-one field. Its menu sits outside the side panel so it is never cut off. */
export function Picker({ label, value, options, placeholder, emptyText, onChange }: PickerProps) {
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<MenuPlace | null>(null)
  const open = place !== null
  const current = options.find((o) => o.value === value)

  const show = () => {
    const el = button.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const below = rect.bottom + 6
    setPlace({
      host: el.closest('.kdata-app') ?? document.body,
      top: below + MENU_HEIGHT > window.innerHeight ? rect.top - MENU_HEIGHT - 6 : below,
      left: rect.left,
      width: rect.width,
    })
  }
  const close = () => {
    setPlace(null)
    button.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const items = menu.current
    ;(
      items?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ??
      items?.querySelector('button')
    )?.focus()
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
    <div className="pl-field">
      <span>{label}</span>
      <button
        ref={button}
        type="button"
        className="pl-picker"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? placeholder}`}
        onClick={() => (open ? close() : show())}
      >
        <span data-empty={!current}>{current?.label ?? placeholder}</span>
      </button>
      {place
        ? createPortal(
            <div
              ref={menu}
              role="listbox"
              aria-label={label}
              className="pl-menu"
              style={{ top: place.top, left: place.left, width: place.width }}
              onKeyDown={onKeys}
            >
              {options.length === 0 ? <p>{emptyText}</p> : null}
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={o.value === value}
                  onClick={() => {
                    onChange(o.value)
                    close()
                  }}
                >
                  <span>{o.label}</span>
                  {o.hint ? <small>{o.hint}</small> : null}
                </button>
              ))}
            </div>,
            place.host,
          )
        : null}
    </div>
  )
}
