import { apiFetch } from '../../../lib/api/client.ts'
import type {
  CatalogSource,
  ConfirmResult,
  DraftColumn,
  OptionItem,
  ConnectorSpec,
  DiscoveredObject,
  PreviewResult,
  SavedObject,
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

export const listObjectMappings = (workspaceId: string, sourceId: string) =>
  apiFetch<{ objects: { object: SavedObject }[] }>(
    `/v1/workspaces/${workspaceId}/data-sources/${sourceId}/objects`,
  ).then((r) => r.objects.map((o) => o.object))

export const removeObject = (workspaceId: string, sourceId: string, objectId: string) =>
  apiFetch<void>(
    `/v1/workspaces/${workspaceId}/data-sources/${sourceId}/objects/${encodeURIComponent(objectId)}`,
    { method: 'DELETE' },
  )

export const disableSource = (workspaceId: string, sourceId: string) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}`, {
    method: 'DELETE',
  })

/** `config_json` and `secret` go together, and only when the connection itself changes. */
export const updateSource = (
  workspaceId: string,
  sourceId: string,
  body: { readonly name: string; readonly config_json?: string; readonly secret?: string },
) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}/connection`, {
    method: 'PUT',
    json: body,
  })

export const deleteSource = (workspaceId: string, sourceId: string) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}/permanent`, {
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

export const listSourceOptions = (
  workspaceId: string,
  sourceId: string,
  field: string,
  configJson = '',
) =>
  apiFetch<{ options: OptionItem[] }>(
    `/v1/workspaces/${workspaceId}/data-sources/${sourceId}/options`,
    { method: 'POST', json: { field, config_json: configJson } },
  ).then((r) => r.options)

export const saveObjectMapping = (
  workspaceId: string,
  sourceId: string,
  body: {
    readonly objectId: string
    readonly displayName: string
    readonly headerRow: number
    readonly configJson: string
    readonly columns: readonly DraftColumn[]
  },
) =>
  apiFetch<{ version: number }>(`/v1/workspaces/${workspaceId}/data-sources/${sourceId}/objects`, {
    method: 'PUT',
    json: {
      object_id: body.objectId,
      display_name: body.displayName,
      header_row: body.headerRow,
      config_json: body.configJson,
      columns: body.columns.map((c) => ({
        source_name: c.sourceName,
        target_name: c.targetName,
        type_name: c.typeName,
        included: c.included,
        sensitive: c.sensitive,
      })),
    },
  })

export const confirmObject = (workspaceId: string, sourceId: string, objectId: string) =>
  apiFetch<ConfirmResult>(
    `/v1/workspaces/${workspaceId}/data-sources/${sourceId}/objects/${encodeURIComponent(objectId)}/confirm`,
    { method: 'POST' },
  )
