import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { ApiError } from '../../../lib/api/client.ts'
import { keys } from '../../../lib/query/keys.ts'
import {
  approveAgentProposal,
  createAgentToken,
  listAgentProposals,
  listAgentTokens,
  rejectAgentProposal,
  revokeAgentToken,
  type CreatedAgentToken,
} from '../services/agent-access.service.ts'

const ALL_SCOPES = [
  'sources:read',
  'pipelines:read',
  'pipelines:run',
  'pipelines:edit',
  'data:query',
] as const

// The shared endpoint signs in through the browser; in development the API is on its own port.
const MCP_URL = `${import.meta.env.VITE_PUBLIC_API_URL ?? 'http://localhost:8080'}/mcp`

export function AgentAccessPage() {
  const { t } = useTranslation()
  const { workspaceId } = useWorkspace()
  const qc = useQueryClient()
  const [name, setName] = useState('')
  const [scopes, setScopes] = useState<string[]>(['sources:read', 'pipelines:read'])
  const [approvalMode, setApprovalMode] = useState(true)
  const [justCreated, setJustCreated] = useState<CreatedAgentToken | null>(null)

  const tokensQuery = useQuery({
    queryKey: keys.agentTokens(workspaceId ?? ''),
    queryFn: () => listAgentTokens(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })
  const proposalsQuery = useQuery({
    queryKey: keys.agentProposals(workspaceId ?? ''),
    queryFn: () => listAgentProposals(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })

  const createMutation = useMutation({
    mutationFn: () =>
      createAgentToken(workspaceId ?? '', {
        name: name.trim(),
        scopes,
        approval_mode: approvalMode,
        expires_days: 30,
      }),
    onSuccess: (res) => {
      setJustCreated(res)
      setName('')
      void qc.invalidateQueries({ queryKey: keys.agentTokens(workspaceId ?? '') })
    },
  })

  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokeAgentToken(workspaceId ?? '', id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.agentTokens(workspaceId ?? '') }),
  })
  const approveMutation = useMutation({
    mutationFn: (id: string) => approveAgentProposal(workspaceId ?? '', id),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: keys.agentProposals(workspaceId ?? '') }),
  })
  const rejectMutation = useMutation({
    mutationFn: (id: string) => rejectAgentProposal(workspaceId ?? '', id),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: keys.agentProposals(workspaceId ?? '') }),
  })

  if (!workspaceId) return null

  const isPlanGated =
    createMutation.error instanceof ApiError && createMutation.error.status === 402

  const toggleScope = (s: string) => {
    setScopes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  }

  return (
    <div className="grid min-w-0 gap-5">
      <div>
        <h1 className="m-0 text-2xl font-extrabold tracking-tight">{t('agentAccess.title')}</h1>
        <p className="d-muted m-0 mt-1 text-sm">{t('agentAccess.subtitle')}</p>
        <p className="d-muted m-0 mt-2 font-mono text-xs break-all">
          {t('agentAccess.endpointLabel')}: /v1/workspaces/{workspaceId}/mcp
        </p>
      </div>

      <section className="d-card grid gap-2 p-4">
        <h2 className="m-0 text-base font-bold">{t('agentAccess.installTitle')}</h2>
        <p className="d-muted m-0 text-xs">{t('agentAccess.installBody')}</p>
        <code className="d-row overflow-x-auto p-2.5 font-mono text-xs break-all">
          claude mcp add --transport http kdata {MCP_URL}
        </code>
      </section>

      {isPlanGated ? (
        <div role="alert" className="d-card grid gap-1.5 border-[#d97706]/40 bg-[#d97706]/10 p-5">
          <h2 className="m-0 text-base font-bold">{t('agentAccess.upgradeTitle')}</h2>
          <p className="d-muted m-0 text-sm">{t('agentAccess.upgradeBody')}</p>
        </div>
      ) : null}

      {justCreated ? (
        <div role="status" className="d-card grid gap-2 border-[#059669]/40 bg-[#059669]/10 p-4">
          <h2 className="m-0 text-sm font-bold">{t('agentAccess.tokenOnceTitle')}</h2>
          <p className="d-muted m-0 text-xs">{t('agentAccess.tokenOnceBody')}</p>
          <code className="overflow-x-auto rounded-lg bg-black/10 p-2.5 font-mono text-xs break-all">
            {justCreated.token}
          </code>
        </div>
      ) : null}

      <form
        className="d-card grid gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim() && scopes.length > 0) createMutation.mutate()
        }}
      >
        <label className="grid gap-1 text-xs font-semibold">
          {t('agentAccess.tokenName')}
          <input value={name} onChange={(e) => setName(e.target.value)} className="d-input" />
        </label>
        <div className="grid gap-1.5 text-xs">
          <span className="font-semibold">{t('agentAccess.scopes')}</span>
          <div className="flex flex-wrap gap-2">
            {ALL_SCOPES.map((s) => (
              <label
                key={s}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--d-line)] px-3 py-1"
              >
                <input
                  type="checkbox"
                  checked={scopes.includes(s)}
                  onChange={() => toggleScope(s)}
                />
                <span className="font-mono text-[11px]">{s}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={approvalMode}
            onChange={(e) => setApprovalMode(e.target.checked)}
          />
          <span>{t('agentAccess.approvalMode')}</span>
        </label>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="d-btn d-btn-primary w-fit text-xs"
        >
          {t('agentAccess.createToken')}
        </button>
      </form>

      <section className="d-card grid gap-3 p-4">
        <h2 className="m-0 text-base font-bold">{t('agentAccess.tokensTitle')}</h2>
        {(tokensQuery.data ?? []).length === 0 ? (
          <p className="d-muted m-0 text-xs">{t('agentAccess.noTokens')}</p>
        ) : (
          <div className="grid gap-2">
            {(tokensQuery.data ?? []).map((tok) => (
              <div
                key={tok.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--d-line)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="m-0 font-bold">{tok.name}</p>
                  <p className="d-muted m-0 font-mono text-[11px]">{tok.scopes}</p>
                </div>
                {tok.revoked ? (
                  <span className="d-muted text-xs">{t('agentAccess.revoked')}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => revokeMutation.mutate(tok.id)}
                    className="d-btn d-btn-quiet text-xs"
                  >
                    {t('agentAccess.revoke')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="d-card grid gap-3 p-4">
        <h2 className="m-0 text-base font-bold">{t('agentAccess.proposalsTitle')}</h2>
        {(proposalsQuery.data ?? []).length === 0 ? (
          <p className="d-muted m-0 text-xs">{t('agentAccess.noProposals')}</p>
        ) : (
          <div className="grid gap-2">
            {(proposalsQuery.data ?? []).map((prop) => (
              <div
                key={prop.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--d-line)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="m-0 font-mono font-bold">{prop.tool_name}</p>
                  <p className="d-muted m-0 break-all">{prop.arguments_json}</p>
                </div>
                {prop.state === 'pending' ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => approveMutation.mutate(prop.id)}
                      className="d-btn d-btn-primary text-xs"
                    >
                      {t('agentAccess.approve')}
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectMutation.mutate(prop.id)}
                      className="d-btn d-btn-quiet text-xs"
                    >
                      {t('agentAccess.reject')}
                    </button>
                  </div>
                ) : (
                  <span className="d-muted uppercase">{prop.state}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
