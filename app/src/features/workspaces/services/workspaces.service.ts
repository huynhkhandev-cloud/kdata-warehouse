import { apiFetch } from '../../../lib/api/client.ts'

export interface WorkspaceSummary {
  readonly id: string
  readonly name: string
  readonly slug: string
  readonly status: string
}

export interface WorkspaceDetail extends WorkspaceSummary {
  readonly role: string
}

export interface Member {
  readonly user_id: string
  readonly role: string
  readonly display_name: string
  readonly email: string
}

export const listWorkspaces = () =>
  apiFetch<{ workspaces: WorkspaceSummary[] }>('/v1/workspaces').then((r) => r.workspaces)

export const createWorkspace = (name: string, slug: string) =>
  apiFetch<WorkspaceSummary>('/v1/workspaces', { method: 'POST', json: { name, slug } })

export const getWorkspace = (id: string) => apiFetch<WorkspaceDetail>(`/v1/workspaces/${id}`)

export const listMembers = (id: string) =>
  apiFetch<{ members: Member[] }>(`/v1/workspaces/${id}/members`).then((r) => r.members)

export const getUsage = (id: string) => apiFetch<unknown>(`/v1/workspaces/${id}/usage`)
