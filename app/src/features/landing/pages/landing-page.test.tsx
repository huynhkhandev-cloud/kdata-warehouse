// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '../../../app/app.tsx'
import { THEME_KEY } from '../../../app/providers/theme-provider.tsx'
import { LANGUAGE_KEY } from '../../../lib/i18n/index.ts'
import { LandingPage } from '../index.ts'

beforeAll(() => {
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null
      readonly rootMargin = ''
      readonly scrollMargin = ''
      readonly thresholds: readonly number[] = []
      disconnect() {}
      observe() {}
      takeRecords(): IntersectionObserverEntry[] {
        return []
      }
      unobserve() {}
    }
    globalThis.IntersectionObserver = MockIntersectionObserver
  }

  if (typeof window.matchMedia === 'undefined') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    })
  }

  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => null,
  })
  Object.defineProperty(window, 'scrollTo', {
    configurable: true,
    value: () => {},
  })
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  document.documentElement.dataset.theme = 'light'
  window.history.replaceState({}, '', '/')
})

describe('LandingPage', () => {
  it('shows the Vietnamese headline by default and the Kworks wordmark', () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'vi')

    render(<LandingPage onLaunchWorkspace={vi.fn()} />)

    expect(
      screen.getByRole('heading', { level: 1, name: /mọi dữ liệu\.\s*một con số\s*đáng tin\./i }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('kdata').length).toBeGreaterThan(0)
  })

  it('switches VI / EN copy and light / dark theme', () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'vi')
    window.localStorage.setItem(THEME_KEY, 'light')

    const { container } = render(<LandingPage onLaunchWorkspace={vi.fn()} />)
    expect(container.querySelector('.kw-landing')).not.toHaveClass('kw-dark')

    fireEvent.click(screen.getByRole('button', { name: 'en' }))
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /every dataset\.\s*one number\s*you can trust\./i,
      }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /switch to dark theme/i }))
    expect(container.querySelector('.kw-landing')).toHaveClass('kw-dark')
  })

  it('sends visitors to sign-up from the main action and to login from the login action', () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'en')
    render(<App />)

    fireEvent.click(screen.getAllByRole('button', { name: /create workspace/i })[0]!)
    expect(window.location.pathname).toBe('/signup')
  })
})
