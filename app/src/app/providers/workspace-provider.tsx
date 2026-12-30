import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  lastWorkspace,
  rememberWorkspace,
} from '../../features/workspaces/services/last-workspace.ts'

interface WorkspaceValue {
  readonly workspaceId: string | null
  readonly select: (id: string) => void
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null)

/** Holds the workspace the user picked in the modal; persisted so /app survives a reload. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspaceId, setWorkspaceId] = useState<string | null>(() => lastWorkspace())
  const select = useCallback((id: string) => {
    rememberWorkspace(id)
    setWorkspaceId(id)
  }, [])
  const value = useMemo(() => ({ workspaceId, select }), [workspaceId, select])
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace(): WorkspaceValue {
  const v = useContext(WorkspaceContext)
  if (v === null) throw new Error('useWorkspace outside WorkspaceProvider')
  return v
}
