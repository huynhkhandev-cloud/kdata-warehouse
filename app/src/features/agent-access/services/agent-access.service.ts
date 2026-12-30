import { apiFetch } from '../../../lib/api/client.ts'

export interface AgentTokenSummary {
  readonly id: string
  readonly name: string
  readonly scopes: string
  readonly approval_mode: boolean
  readonly expires_at: string
  readonly last_used_at: string
  readonly revoked: boolean
}

export interface CreatedAgentToken {
  readonly id: string
  readonly name: string
  readonly token: string
  readonly scopes: string
  readonly approval_mode: boolean
}

export interface AgentProposal {
  readonly id: string
  readonly token_id: string
  readonly owner_id: string
  readonly tool_name: string
  readonly arguments_json: string
  readonly state: 'pending' | 'approved' | 'rejected'
  readonly decided_by: string
  readonly result_json: string
  readonly created_at: string
}

export const listAgentTokens = (workspaceId: string) =>
  apiFetch<{ tokens: AgentTokenSummary[] }>(`/v1/workspaces/${workspaceId}/agent-tokens`).then(
    (r) => r.tokens,
  )

export const createAgentToken = (
  workspaceId: string,
  body: { name: string; scopes: string[]; approval_mode: boolean; expires_days: number },
) =>
  apiFetch<CreatedAgentToken>(`/v1/workspaces/${workspaceId}/agent-tokens`, {
    method: 'POST',
    json: body,
  })

export const revokeAgentToken = (workspaceId: string, tokenId: string) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/agent-tokens/${tokenId}`, { method: 'DELETE' })

export const listAgentProposals = (workspaceId: string) =>
  apiFetch<{ proposals: AgentProposal[] }>(`/v1/workspaces/${workspaceId}/agent-proposals`).then(
    (r) => r.proposals,
  )

export const approveAgentProposal = (workspaceId: string, proposalId: string) =>
  apiFetch<{ result_json: string }>(
    `/v1/workspaces/${workspaceId}/agent-proposals/${proposalId}/approve`,
    { method: 'POST' },
  )

export const rejectAgentProposal = (workspaceId: string, proposalId: string) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/agent-proposals/${proposalId}/reject`, {
    method: 'POST',
  })
