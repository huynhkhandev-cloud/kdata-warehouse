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

    // Pasting a whole connection string fills every field, however the provider wrapped it.
    fireEvent.paste(screen.getByLabelText('Connection link'), {
      clipboardData: {
        getData: () => "psql 'postgresql://reader:secret@db.example.com/sales?sslmode=require'",
      },
    })
    expect(screen.getByLabelText('Server address')).toHaveValue('db.example.com')
    expect(screen.getByLabelText('Database name')).toHaveValue('sales')
    expect(screen.getByLabelText('Username')).toHaveValue('reader')
    expect(screen.getByLabelText('Password')).toHaveValue('secret')

    // SSRF guard rejects localhost right in the browser before submitting.
    fireEvent.change(screen.getByLabelText('Server address'), { target: { value: 'localhost' } })
    fireEvent.change(screen.getByLabelText('Database name'), { target: { value: 'app' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ro' } })
    fireEvent.click(screen.getByRole('button', { name: 'Test connection' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/blocked for security/i)
  })

  it('reloads the table list without registering the source again', async () => {
    await i18n.changeLanguage('en')
    const reply = (body: unknown) =>
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    const orders = { id: 'public.orders', name: 'orders', kind: 'table', columns: [] }
    let discoveries = 0
    let registrations = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url === '/v1/connectors') {
        return reply({
          connectors: [
            {
              id: 'postgres',
              display_name: 'PostgreSQL',
              category: 'database',
              connection_method: 'form',
              secret_fields: ['password'],
            },
          ],
        })
      }
      if (url.endsWith('/data-sources/catalog')) {
        if (init?.method !== 'POST') return reply({ data_sources: [] })
        registrations += 1
        return reply({ id: 'src_9' })
      }
      if (url.endsWith('/test')) return reply({ ok: true, message: '' })
      if (url.endsWith('/discover')) {
        discoveries += 1
        return reply({ objects: discoveries === 1 ? [] : [orders] })
      }
      return reply({})
    })

    renderSources()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Connect source' }))[0]!)
    fireEvent.click(await screen.findByText('PostgreSQL'))
    fireEvent.change(screen.getByLabelText('Server address'), {
      target: { value: 'db.example.com' },
    })
    fireEvent.change(screen.getByLabelText('Database name'), { target: { value: 'sales' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'reader' } })
    fireEvent.click(screen.getByRole('button', { name: 'Test connection' }))

    await screen.findByText('No tables found in this source yet.')
    const reload = screen.getByRole('button', { name: 'Reload' })
    await waitFor(() => expect(reload).toBeEnabled())
    expect(screen.getByRole('button', { name: /Continue|Next/ })).toBeDisabled()

    fireEvent.click(reload)
    expect(await screen.findByText('orders')).toBeInTheDocument()
    expect(registrations).toBe(1)
  })

  it('takes several tables at once and loads each of them', async () => {
    await i18n.changeLanguage('en')
    const calls = mockWarehouse([])
    renderSources()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Connect source' }))[0]!)
    fireEvent.click(await screen.findByText('PostgreSQL'))
    fireEvent.change(screen.getByLabelText('Server address'), {
      target: { value: 'db.example.com' },
    })
    fireEvent.change(screen.getByLabelText('Database name'), { target: { value: 'sales' } })
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'reader' } })
    fireEvent.click(screen.getByRole('button', { name: 'Test connection' }))

    fireEvent.click(await screen.findByRole('button', { name: 'Select all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Get 2 tables' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish & save' }))

    await screen.findByText('View all sources')
    expect(calls).toContain('POST /objects/public.orders/confirm')
    expect(calls).toContain('POST /objects/public.users/confirm')
  })

  it('adds and removes tables of a source already connected', async () => {
    await i18n.changeLanguage('en')
    const calls = mockWarehouse(['public.orders'])
    renderSources()
    fireEvent.click(await screen.findByRole('button', { name: 'Tables' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: /users/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /orders/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Save: add 1, remove 1' }))

    await screen.findByText('Changes saved.')
    expect(calls).toContain('DELETE /objects/public.orders')
    expect(calls).toContain('POST /objects/public.users/confirm')
    expect(calls).not.toContain('POST /objects/public.orders/confirm')
  })

  it('renames a source from its row', async () => {
    await i18n.changeLanguage('en')
    const calls = mockWarehouse(['public.orders'])
    renderSources()

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Renamed' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await screen.findByText('Changes saved.')
    expect(calls.some((c) => c.startsWith('PUT ') && c.endsWith('/connection'))).toBe(true)
  })

  it('asks before deleting a source', async () => {
    await i18n.changeLanguage('en')
    const calls = mockWarehouse(['public.orders'])
    renderSources()

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(calls.some((c) => c.startsWith('DELETE '))).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Delete for good' }))

    await waitFor(() =>
      expect(calls.some((c) => c.startsWith('DELETE ') && c.endsWith('/permanent'))).toBe(true),
    )
  })
})

/** A postgres source with two tables; `added` are the ones already in the warehouse. */
function mockWarehouse(added: readonly string[]): string[] {
  const calls: string[] = []
  const reply = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  const table = (name: string) => ({
    id: `public.${name}`,
    schema_name: 'public',
    name,
    kind: 'table',
    columns: [],
  })
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString()
    const method = init?.method ?? 'GET'
    const objectAt = url.indexOf('/objects/')
    if (objectAt >= 0) calls.push(`${method} ${url.slice(objectAt)}`)
    else if (method !== 'GET') calls.push(`${method} ${url}`)
    if (url === '/v1/connectors') {
      return reply({
        connectors: [
          {
            id: 'postgres',
            display_name: 'PostgreSQL',
            category: 'database',
            connection_method: 'form',
            secret_fields: ['password'],
          },
        ],
      })
    }
    if (url.includes('/data-sources/catalog')) {
      if (method === 'POST') return reply({ id: 'src_9' })
      return reply({
        data_sources:
          added.length === 0
            ? []
            : [{ id: 'src_9', name: 'Sales', connector_id: 'postgres', status: 'active' }],
      })
    }
    if (url.endsWith('/test')) return reply({ ok: true, message: '' })
    if (url.endsWith('/discover')) return reply({ objects: [table('orders'), table('users')] })
    if (url.endsWith('/preview')) {
      return reply({
        columns: [{ name: 'id', type_name: 'integer', nullable: false }],
        rows: [['1']],
        warnings: [],
      })
    }
    if (url.endsWith('/confirm')) {
      return reply({ rows_loaded: 1, rows_rejected: 0, new_columns: [] })
    }
    if (url.endsWith('/objects') && method === 'GET') {
      return reply({
        objects: added.map((id) => ({
          object: { object_id: id, display_name: id, status: 'ready', rows_loaded: 1 },
        })),
      })
    }
    return reply({ version: 1 })
  })
  return calls
}
