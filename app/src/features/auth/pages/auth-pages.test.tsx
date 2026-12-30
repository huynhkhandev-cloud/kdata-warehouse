// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '../../../app/app.tsx'
import { THEME_KEY } from '../../../app/providers/theme-provider.tsx'
import i18n, { LANGUAGE_KEY } from '../../../lib/i18n/index.ts'
import { passwordStrength, safeReturnTo } from '../schemas/credentials.schema.ts'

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

  if (typeof globalThis.ResizeObserver === 'undefined') {
    class MockResizeObserver implements ResizeObserver {
      disconnect() {}
      observe() {}
      unobserve() {}
    }
    globalThis.ResizeObserver = MockResizeObserver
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
  if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function close() {
      this.open = false
    }
  }
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.clear()
  document.documentElement.dataset.theme = 'light'
  window.history.replaceState({}, '', '/')
})

describe('KTask-style Liquid Glass Auth Pages', () => {
  it('renders /login lock-screen desk, floating fields, password reveal, OIDC pills, and theme/locale switches', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'vi')
    window.localStorage.setItem(THEME_KEY, 'light')
    await i18n.changeLanguage('vi')
    window.history.replaceState({}, '', '/login')

    const { container } = render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Đăng nhập' })).toBeInTheDocument()
    expect(screen.getByText('Medallion SLA')).toBeInTheDocument()
    expect(screen.getByLabelText('Địa chỉ email')).toBeInTheDocument()

    const passwordInput = screen.getByLabelText('Mật khẩu')
    expect(passwordInput).toHaveAttribute('type', 'password')

    const revealBtn = screen.getByRole('button', { name: 'Hiện ký tự' })
    fireEvent.click(revealBtn)
    expect(passwordInput).toHaveAttribute('type', 'text')

    expect(screen.getByRole('link', { name: /Google/i })).toHaveAttribute(
      'href',
      '/v1/auth/oidc/google/start?return=%2Fworkspaces',
    )
    expect(screen.getByRole('link', { name: /KAuth/i })).toHaveAttribute(
      'href',
      '/v1/auth/oidc/kauth/start?return=%2Fworkspaces',
    )

    // Switch language VI -> EN via top menu bar
    fireEvent.click(screen.getByRole('button', { name: 'Tiếng Anh' }))
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
    })

    // Toggle light -> dark theme via sky switch
    fireEvent.click(screen.getByRole('switch', { name: /switch to dark mode/i }))
    expect(container.querySelector('.kdata-app')).toHaveAttribute('data-theme', 'dark')
  })

  it('switches tabs to /signup, updates 4-step password strength meter, and aliases /register -> /signup', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'en')
    await i18n.changeLanguage('en')
    window.history.replaceState({}, '', '/register?returnTo=%2Fworkspaces')

    const { container } = render(<App />)

    await waitFor(() => {
      expect(window.location.pathname).toBe('/signup')
    })
    expect(screen.getByRole('heading', { level: 1, name: 'Create an account' })).toBeInTheDocument()

    const passwordInput = screen.getByLabelText('Password')
    const meter = container.querySelector('.kd-field-meter')
    expect(meter).toHaveAttribute('data-score', '0')

    fireEvent.change(passwordInput, { target: { value: 'StrongDataVault!2026' } })
    expect(meter).toHaveAttribute('data-score', '4')
    expect(passwordStrength('short')).toBe(0)
    expect(passwordStrength('StrongDataVault!2026')).toBe(4)
  })

  it('submits /login credentials via auth service and blocks open-redirect targets', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'en')
    await i18n.changeLanguage('en')
    window.history.replaceState({}, '', '/login?next=//evil.example/phish')

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/v1/auth/login') {
        return new Response(JSON.stringify({ token: 'tok_test_1', user_id: 'usr_1' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url === '/v1/me') {
        return new Response(
          JSON.stringify({
            id: 'usr_1',
            email: 'analyst@kworks.io',
            display_name: 'KData Analyst',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (url === '/v1/workspaces') {
        return new Response(JSON.stringify({ workspaces: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    render(<App />)

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'analyst@kworks.io' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'GovernedWarehouse123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(window.location.pathname).toBe('/workspaces')
    })
    expect(fetchMock).toHaveBeenCalled()
    expect(safeReturnTo('//evil.example')).toBe('/workspaces')
    expect(safeReturnTo('/workspaces/ws-1')).toBe('/workspaces/ws-1')
  })

  it('handles /forgot-password submission and /reset-password missing vs valid token states', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'en')
    await i18n.changeLanguage('en')
    window.history.replaceState({}, '', '/forgot-password')

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/v1/auth/password/forgot' || url === '/v1/auth/password/reset') {
        return new Response(null, { status: 204 })
      }
      return new Response('{}', { status: 200 })
    })

    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Reset password' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'architect@kworks.io' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }))

    await waitFor(() => {
      expect(screen.getByText(/sent a password reset link/i)).toBeInTheDocument()
    })

    cleanup()
    window.history.replaceState({}, '', '/reset-password')
    render(<App />)
    expect(screen.getByRole('alert')).toHaveTextContent(/missing its verification token/i)
    expect(screen.getByRole('link', { name: /request a new reset link/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    )

    cleanup()
    window.history.replaceState({}, '', '/reset-password?token=rst_valid_token_99')
    render(<App />)
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'UpdatedSapphireKey!2026' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Update password' }))

    await waitFor(() => {
      expect(screen.getByText(/your password has been updated/i)).toBeInTheDocument()
    })
  })

  it('renders /verify-email verification flow and /invite/:token workspace invitation card', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'en')
    await i18n.changeLanguage('en')

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/v1/auth/email/verify') {
        return new Response(JSON.stringify({ email: 'analyst@kworks.io' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url === '/v1/invitations/inv_tok_77') {
        return new Response(
          JSON.stringify({
            workspace_id: 'ws_fin',
            workspace_name: 'Finance Medallion',
            email: 'analyst@kworks.io',
            role: 'editor',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      return new Response('{}', { status: 200 })
    })

    window.history.replaceState({}, '', '/verify-email?token=ver_tok_88')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText(/your email address is verified/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: /continue to kdata/i })).toHaveAttribute(
      'href',
      '/workspaces',
    )

    cleanup()
    window.history.replaceState({}, '', '/invite/inv_tok_77')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Finance Medallion')).toBeInTheDocument()
    })
    expect(screen.getByText('analyst@kworks.io')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /create account to accept/i })).toHaveAttribute(
      'href',
      '/signup?returnTo=%2Finvite%2Finv_tok_77',
    )
  })
})
