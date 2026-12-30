import { confirmObject, previewSource, saveObjectMapping } from '../services/sources.service.ts'
import type { ConfirmResult, DiscoveredObject, DraftColumn } from '../types/source.types.ts'
import { draftFromColumns, draftFromGrid, guessHeaderRow } from './draft.ts'

export interface TableTask {
  readonly id: string
  readonly name: string
  readonly run: () => Promise<ConfirmResult>
}

export interface TableOutcome {
  readonly id: string
  readonly name: string
  /** Null when this table could not be loaded; the others still go ahead. */
  readonly result: ConfirmResult | null
}

/** The table name, with its schema only when that is not the everyday one. */
export function tableLabel(object: DiscoveredObject): string {
  const schema = object.schema_name
  return schema && schema !== 'public' ? `${schema}.${object.name}` : object.name
}

/** Saves one table's columns, then loads it for the first time. */
export async function saveAndLoad(
  workspaceId: string,
  sourceId: string,
  table: {
    readonly objectId: string
    readonly displayName: string
    readonly headerRow: number
    readonly configJson: string
    readonly columns: readonly DraftColumn[]
  },
): Promise<ConfirmResult> {
  await saveObjectMapping(workspaceId, sourceId, table)
  return confirmObject(workspaceId, sourceId, table.objectId)
}

/** A table taken as it is: every column, types read from a sample. */
export function wholeTable(
  workspaceId: string,
  sourceId: string,
  object: DiscoveredObject,
  configJson = '',
): TableTask {
  const name = tableLabel(object)
  return {
    id: object.id,
    name,
    run: async () => {
      const preview = await previewSource(workspaceId, sourceId, object.id, 50)
      const draft =
        object.kind === 'sheet_tab'
          ? draftFromGrid(preview.rows, guessHeaderRow(preview.rows))
          : draftFromColumns(preview)
      return saveAndLoad(workspaceId, sourceId, {
        objectId: object.id,
        displayName: name,
        headerRow: draft.headerRow,
        configJson,
        columns: draft.columns,
      })
    },
  }
}

/** Loads tables one at a time so the source database is not hit all at once. */
export async function runTableTasks(
  tasks: readonly TableTask[],
  onProgress: (index: number, name: string) => void,
): Promise<readonly TableOutcome[]> {
  let outcomes: readonly TableOutcome[] = []
  for (const [index, task] of tasks.entries()) {
    onProgress(index + 1, task.name)
    const result = await task.run().catch(() => null)
    outcomes = [...outcomes, { id: task.id, name: task.name, result }]
  }
  return outcomes
}
