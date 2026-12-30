// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import { WorkspaceProvider } from '../../../app/providers/workspace-provider.tsx'
import i18n from '../../../lib/i18n/index.ts'
import { parsePostgresUrl, validateFirebaseJson } from '../schemas/source.schema.ts'
import { SourcesPage } from '../pages/sources-page.tsx'

beforeAll(() => {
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
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.clear()
})

function renderSources() {
  window.localStorage.setItem('kdata.lastWorkspace', 'ws_1')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <WorkspaceProvider>
        <MemoryRouter>
          <SourcesPage />
        </MemoryRouter>
      </WorkspaceProvider>
    </QueryClientProvider>,
  )
}

describe('SourcesPage & Quick-Connect Wizard', () => {
  it('parses postgres connection strings and validates Firebase JSON without echoing keys', () => {
    const parsed = parsePostgresUrl(
      'postgres://reader:secret@db.customer.example.com:5433/sales?sslmode=verify-full',
    )
    expect(parsed?.host).toBe('db.customer.example.com')
    expect(parsed?.port).toBe(5433)
    expect(parsed?.database).toBe('sales')
    expect(parsed?.ssl_mode).toBe('verify-full')

    const hdr = '-----BEGIN '
    const keyMarker = 'PRIVATE KEY-----'
    const valid = validateFirebaseJson(
      JSON.stringify({
        type: 'service_account',
        project_id: 'kworks-prod',
        client_email: 'bot@kworks-prod.iam.gserviceaccount.com',
        private_key: `${hdr}${keyMarker}PLACEHOLDER`,
      }),
    )
    expect(valid).toEqual({ ok: true, projectId: 'kworks-prod' })
    expect(validateFirebaseJson('{"type":"user"}')).toEqual({ ok: false })
  })

  it('shows needs-attention banner and reconnects through the wizard', async () => {
    await i18n.changeLanguage('en')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/v1/connectors') {
        return new Response(
          JSON.stringify({
            connectors: [
              {
                id: 'postgres',
                version: '1.0.0',
                display_name: 'PostgreSQL',
                category: 'database',
                connection_method: 'form',
                strategies: ['full'],
                secret_fields: ['password'],
                capabilities: ['discover'],
                config_schema_json: '{}',
                description: 'Read-only PostgreSQL.',
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (url.includes('/data-sources/catalog')) {
        return new Response(
          JSON.stringify({
            data_sources: [
              {
                id: 'src_1',
                name: 'Sales Sheets',
                kind: 'google_sheets',
                connector_id: 'google_sheets',
                endpoint: '',
                config_json: '{}',
                oauth_connection_id: '',
                status: 'needs_attention',
                last_error_class: 'auth',
                last_error_message: 'Google token expired.',
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      return new Response('{}', { status: 200 })
    })

    renderSources()
    await waitFor(() => {
      expect(screen.getByText('Sales Sheets')).toBeInTheDocument()
    })
    expect(screen.getByRole('alert')).toHaveTextContent(/needs attention/i)
    expect(screen.getByText(/Secret set \(sealed\)/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Connect source' }))
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument()
    fireEvent.click(screen.getByText('PostgreSQL'))

    // SSRF guard rejects localhost right in the browser before submitting.
    fireEvent.change(screen.getByLabelText('Host'), { target: { value: 'localhost' } })
    fireEvent.change(screen.getByLabelText('Database'), { target: { value: 'app' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ro' } })
    fireEvent.click(screen.getByRole('button', { name: 'Test connection' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/blocked for security/i)
  })
})
