// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { WorkspaceProvider } from '../../../app/providers/workspace-provider.tsx'
import i18n from '../../../lib/i18n/index.ts'
import { denyUrl } from '../services/oauth.service.ts'
import { ConnectPage } from './connect-page.tsx'

const QUERY =
  '?client_id=cli_1&redirect_uri=http%3A%2F%2Flocalhost%3A53123%2Fcallback&code_challenge=abc&state=xyz'

beforeAll(async () => {
  await i18n.changeLanguage('en')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.clear()
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function mockApi(consent: () => Response) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString()
    if (url.startsWith('/v1/oauth/consent')) {
      return init?.method === 'POST' ? consent() : json({ client_name: 'Claude Code' })
    }
    return json({ workspaces: [{ id: 'ws_1', name: 'Shop', slug: 'shop', status: 'active' }] })
  })
}

function renderPage(query = QUERY, onRedirect = vi.fn()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <WorkspaceProvider>
        <MemoryRouter initialEntries={[`/connect${query}`]}>
          <ConnectPage onRedirect={onRedirect} />
        </MemoryRouter>
      </WorkspaceProvider>
    </QueryClientProvider>,
  )
  return onRedirect
}

describe('ConnectPage', () => {
  it('names the client and where it returns, then sends the chosen permissions', async () => {
    const fetchSpy = mockApi(() => json({ redirect_url: 'http://localhost:53123/callback?code=c' }))
    const onRedirect = renderPage()

    expect(await screen.findByRole('heading', { name: /Claude Code/ })).toBeInTheDocument()
    expect(screen.getByText(/localhost:53123/)).toBeInTheDocument()
    await screen.findByRole('option', { name: 'Shop' })
    fireEvent.click(screen.getByRole('checkbox', { name: /Run pipelines/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }))

    await waitFor(() =>
      expect(onRedirect).toHaveBeenCalledWith('http://localhost:53123/callback?code=c'),
    )
    const post = fetchSpy.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({
      client_id: 'cli_1',
      redirect_uri: 'http://localhost:53123/callback',
      code_challenge: 'abc',
      state: 'xyz',
      workspace_id: 'ws_1',
      scopes: ['sources:read', 'pipelines:read', 'pipelines:edit', 'data:query'],
      approval_mode: true,
    })
  })

  it('explains the plan requirement when the workspace has no MCP entitlement', async () => {
    mockApi(() => json({ error: { code: 'plan_required', message: 'no' } }, 402))
    const onRedirect = renderPage()
    await screen.findByRole('option', { name: 'Shop' })
    fireEvent.click(await screen.findByRole('button', { name: 'Allow' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('plan')
    expect(onRedirect).not.toHaveBeenCalled()
  })

  it('refuses a link without the sign-in details', async () => {
    mockApi(() => json({}))
    renderPage('?client_id=cli_1')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Allow' })).not.toBeInTheDocument()
  })

  it('builds the cancel address without losing the client query', () => {
    expect(denyUrl('http://localhost:53123/callback?x=1', 'a b')).toBe(
      'http://localhost:53123/callback?x=1&error=access_denied&state=a+b',
    )
  })
})
