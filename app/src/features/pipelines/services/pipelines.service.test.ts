// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PipelineGraph } from '../types/pipeline.types.ts'
import { savePipelineDraft, startGraphRun, validatePipelineDraft } from './pipelines.service.ts'

const graph: PipelineGraph = {
  nodes: [{ id: 'n_1', type: 'source.table', config_json: '{}', position: { x: 40.6, y: 79.2 } }],
  edges: [],
  schedule: {
    cron: '0 6 * * *',
    timezone: 'UTC',
    catch_up: 'latest_only',
    max_concurrency: 1,
    timeout_seconds: 300,
  },
}

const fakeFetch = () => {
  const fetchMock = vi.fn(
    async (_path: string, _init?: RequestInit) => new Response('{"id":"run_1"}', { status: 200 }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

describe('pipelines service', () => {
  it('sends whole-number positions, the only kind the server accepts', async () => {
    const fetchMock = fakeFetch()
    await savePipelineDraft('ws', 'p', graph)
    await validatePipelineDraft('ws', 'p', graph)
    for (const [, init] of fetchMock.mock.calls) {
      const sent = JSON.parse(JSON.parse(String(init?.body)).graph_json) as PipelineGraph
      expect(sent.nodes[0].position).toEqual({ x: 41, y: 79 })
    }
  })

  it('sends an idempotency key when starting a run', async () => {
    const fetchMock = fakeFetch()
    await startGraphRun('ws', 'p')
    const headers = fetchMock.mock.calls[0][1]?.headers as Record<string, string>
    expect(headers['idempotency-key']).toBeTruthy()
  })
})
