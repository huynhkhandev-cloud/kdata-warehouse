import { apiFetch } from '../../../lib/api/client.ts'
import type {
  CatalogSource,
  ConnectorSpec,
  DiscoveredObject,
  PreviewResult,
  TestSourceResult,
} from '../types/source.types.ts'

export const listConnectors = () =>
  apiFetch<{ connectors: ConnectorSpec[] }>('/v1/connectors').then((r) => r.connectors)

export const listCatalogSources = (workspaceId: string, limit = 50, offset = 0) =>
  apiFetch<{ data_sources: CatalogSource[] }>(
    `/v1/workspaces/${workspaceId}/data-sources/catalog?limit=${limit}&offset=${offset}`,
  ).then((r) => r.data_sources)

export interface RegisterCatalogSourceInput {
  readonly name: string
  readonly connector_id: string
  readonly config_json: string
  readonly oauth_connection_id?: string
  readonly secret?: string
}

export const registerCatalogSource = (workspaceId: string, body: RegisterCatalogSourceInput) =>
  apiFetch<{ id: string }>(`/v1/workspaces/${workspaceId}/data-sources/catalog`, {
    method: 'POST',
    json: {
      name: body.name,
      connector_id: body.connector_id,
      config_json: body.config_json,
      oauth_connection_id: body.oauth_connection_id ?? '',
      secret: body.secret ?? '',
    },
  })

export const testSource = (workspaceId: string, sourceId: string) =>
  apiFetch<TestSourceResult>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}/test`, {
    method: 'POST',
  })

export const discoverSource = (workspaceId: string, sourceId: string) =>
  apiFetch<{ objects: DiscoveredObject[] }>(
    `/v1/workspaces/${workspaceId}/data-sources/${sourceId}/discover`,
  ).then((r) => r.objects)

export const previewSource = (
  workspaceId: string,
  sourceId: string,
  objectId: string,
  limit = 50,
) =>
  apiFetch<PreviewResult>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}/preview`, {
    method: 'POST',
    json: { object_id: objectId, limit },
  })

export const disableSource = (workspaceId: string, sourceId: string) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}`, {
    method: 'DELETE',
  })

export const startOAuth = (workspaceId: string, provider: string, returnTo = '/app/sources') =>
  apiFetch<{ authorize_url: string; state: string; provider: string }>(
    `/v1/workspaces/${workspaceId}/data-sources/oauth/start`,
    {
      method: 'POST',
      json: { provider, return_to: returnTo },
    },
  )
