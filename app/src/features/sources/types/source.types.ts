export type ConnectionMethod = 'oauth' | 'form' | 'service_account_upload' | 'upload'
export type SourceStatus = 'active' | 'connected' | 'needs_attention' | 'disabled'

export interface ConnectorSpec {
  readonly id: string
  readonly version: string
  readonly display_name: string
  readonly category: string
  readonly connection_method: ConnectionMethod
  readonly strategies: readonly string[]
  readonly secret_fields: readonly string[]
  readonly capabilities: readonly string[]
  readonly config_schema_json: string
  readonly description: string
}

export interface CatalogSource {
  readonly id: string
  readonly name: string
  readonly kind: string
  readonly connector_id: string
  readonly endpoint: string
  readonly config_json: string
  readonly oauth_connection_id: string
  readonly status: SourceStatus
  readonly last_error_class: string
  readonly last_error_message: string
}

export interface DiscoveredColumn {
  readonly name: string
  readonly type_name: string
  readonly nullable: boolean
}

export interface DiscoveredObject {
  readonly id: string
  readonly schema_name: string
  readonly name: string
  readonly kind: string
  readonly columns: readonly DiscoveredColumn[]
}

export interface PreviewResult {
  readonly columns: readonly DiscoveredColumn[]
  readonly rows: readonly (readonly string[])[]
  readonly warnings: readonly string[]
}

export interface TestSourceResult {
  readonly ok: boolean
  readonly message: string
}

export interface OptionItem {
  readonly value: string
  readonly label: string
  readonly hint: string
}

export type ColumnType = 'text' | 'integer' | 'decimal' | 'boolean' | 'timestamp'

export interface DraftColumn {
  readonly sourceName: string
  readonly targetName: string
  readonly typeName: ColumnType
  readonly included: boolean
  readonly sensitive: boolean
}

export interface ObjectDraft {
  readonly headerRow: number
  readonly columns: readonly DraftColumn[]
}

export interface SavedObject {
  readonly object_id: string
  readonly display_name: string
  readonly status: string
  readonly rows_loaded: number
}

export interface ConfirmResult {
  readonly object_id: string
  readonly bronze_table: string
  readonly rows_loaded: number
  readonly rows_rejected: number
  readonly version: number
  readonly new_columns: readonly string[]
}
