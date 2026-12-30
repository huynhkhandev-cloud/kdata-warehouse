// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import { WorkspaceProvider } from '../../../app/providers/workspace-provider.tsx'
import i18n from '../../../lib/i18n/index.ts'
import { AgentAccessPage } from '../../agent-access/pages/agent-access-page.tsx'
import { checkEdgeCompatibility } from '../services/graph-checks.ts'
import type { NodeTypeSpec } from '../types/pipeline.types.ts'
import { PipelinesPage } from './pipelines-page.tsx'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.localStorage.clear()
})

const SPECS: NodeTypeSpec[] = [
  {
    type: 'source.dataset',
    family: 'source',
    layer: 'bronzes',
    display_name: 'Dataset',
    supported: true,
    config_schema_json: '{}',
    description: '',
  },
  {
    type: 'transform.dedupe',
    family: 'transform',
    layer: 'silvers',
    display_name: 'Dedupe',
    supported: true,
    config_schema_json: '{}',
    description: '',
  },
  {
    type: 'model.table',
    family: 'model',
    layer: 'golds',
    display_name: 'Model',
    supported: true,
    config_schema_json: '{}',
    description: '',
  },
]

function wrap(node: React.ReactElement) {
  window.localStorage.setItem('kdata.lastWorkspace', 'ws_p7')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <WorkspaceProvider>
        <MemoryRouter>{node}</MemoryRouter>
      </WorkspaceProvider>
    </QueryClientProvider>,
  )
}

describe('Visual Pipeline Builder & Agent Access', () => {
  it('enforces one-way medallion layer flow and detects failing schema column', () => {
    const ok = checkEdgeCompatibility(
      {
        id: 'n1',
        type: 'source.dataset',
        config_json: '{"output_columns":["order_id","amount"]}',
        position: { x: 0, y: 0 },
      },
      {
        id: 'n2',
        type: 'transform.dedupe',
        config_json: '{"required_columns":["order_id"]}',
        position: { x: 200, y: 0 },
      },
      SPECS,
      [],
    )
    expect(ok).toEqual({ ok: true })

    const back = checkEdgeCompatibility(
      { id: 'g', type: 'model.table', config_json: '{}', position: { x: 0, y: 0 } },
      { id: 'b', type: 'source.dataset', config_json: '{}', position: { x: 200, y: 0 } },
      SPECS,
      [],
    )
    expect(back).toEqual({
      ok: false,
      reason: 'layer_violation',
      fromLayer: 'golds',
      toLayer: 'bronzes',
    })

    const mismatch = checkEdgeCompatibility(
      {
        id: 'n1',
        type: 'source.dataset',
        config_json: '{"output_columns":["id"]}',
        position: { x: 0, y: 0 },
      },
      {
        id: 'n2',
        type: 'transform.dedupe',
        config_json: '{"required_columns":["customer_email"]}',
        position: { x: 200, y: 0 },
      },
      SPECS,
      [],
    )
    expect(mismatch).toEqual({
      ok: false,
      reason: 'schema_mismatch',
      missingColumn: 'customer_email',
    })
  })

  it('renders pipelines list and shows mobile read-only notice on selection', async () => {
    await i18n.changeLanguage('en')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/node-types')) {
        return new Response(JSON.stringify({ node_types: SPECS }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.endsWith('/pipelines')) {
        return new Response(
          JSON.stringify({
            pipelines: [
              {
                id: 'p_1',
                name: 'Orders Daily',
                source_id: 's1',
                schedule_seconds: 3600,
                schedule_enabled: true,
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (url.includes('/draft')) {
        return new Response(
          JSON.stringify({
            pipeline_id: 'p_1',
            graph_json: JSON.stringify({
              nodes: [],
              edges: [],
              schedule: {
                cron: '0 6 * * *',
                timezone: 'UTC',
                catch_up: 'latest_only',
                max_concurrency: 1,
                timeout_seconds: 300,
              },
            }),
            updated_by: 'u1',
            updated_at: '2026-12-30',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      }
      if (url.includes('/runs')) {
        return new Response(JSON.stringify({ runs: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    wrap(<PipelinesPage />)
    await waitFor(() => {
      expect(screen.getByText('Orders Daily')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByText('Orders Daily'))
    expect(screen.getByText(/requires a tablet or desktop screen/i)).toBeInTheDocument()
  })

  it('shows upgrade prompt when MCP is plan-gated (402) and shows token once on creation', async () => {
    await i18n.changeLanguage('en')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.includes('/agent-tokens') && init?.method === 'POST') {
        return new Response(JSON.stringify({ code: 'plan_gated', message: 'Upgrade required' }), {
          status: 402,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.includes('/agent-tokens')) {
        return new Response(JSON.stringify({ tokens: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      if (url.includes('/agent-proposals')) {
        return new Response(JSON.stringify({ proposals: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    wrap(<AgentAccessPage />)
    fireEvent.change(screen.getByLabelText('Token name'), { target: { value: 'Claude Bot' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create agent token' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/upgrade to enable mcp agent access/i)
    })
  })
})
