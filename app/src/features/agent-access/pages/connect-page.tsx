import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { BrandMark } from '../../../components/ui/brand-mark.tsx'
import { ApiError } from '../../../lib/api/client.ts'
import { keys } from '../../../lib/query/keys.ts'
import { listWorkspaces } from '../../workspaces/services/workspaces.service.ts'
import { approveConsent, denyUrl, describeClient } from '../services/oauth.service.ts'

const PERMISSIONS = [
  ['sources:read', 'connect.permSources'],
  ['pipelines:read', 'connect.permPipelinesRead'],
  ['pipelines:edit', 'connect.permPipelinesEdit'],
  ['pipelines:run', 'connect.permPipelinesRun'],
  ['data:query', 'connect.permData'],
] as const

interface ConnectPageProps {
  readonly onRedirect?: (url: string) => void
}

/** OAuth consent: an AI app asks to reach one workspace; the signed-in user decides. */
export function ConnectPage({
  onRedirect = (url) => window.location.assign(url),
}: ConnectPageProps) {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const clientId = params.get('client_id') ?? ''
  const redirectUri = params.get('redirect_uri') ?? ''
  const codeChallenge = params.get('code_challenge') ?? ''
  const state = params.get('state') ?? ''
  const complete = clientId !== '' && redirectUri !== '' && codeChallenge !== ''
  // A consent button inside someone else's frame can be clicked by trickery.
  const framed = window.self !== window.top

  const { workspaceId: lastWorkspaceId } = useWorkspace()
  const [picked, setPicked] = useState('')
  const [scopes, setScopes] = useState<readonly string[]>(PERMISSIONS.map(([scope]) => scope))
  const [approvalMode, setApprovalMode] = useState(true)

  const client = useQuery({
    queryKey: ['oauth-client', clientId, redirectUri],
    queryFn: () => describeClient(clientId, redirectUri),
    enabled: complete && !framed,
    retry: false,
  })
  const workspaces = useQuery({ queryKey: keys.workspaces, queryFn: listWorkspaces })
  const list = workspaces.data ?? []
  const workspaceId =
    picked || list.find((w) => w.id === lastWorkspaceId)?.id || (list[0]?.id ?? '')

  const approve = useMutation({
    mutationFn: () =>
      approveConsent({
        client_id: clientId,
        redirect_uri: redirectUri,
        code_challenge: codeChallenge,
        state,
        workspace_id: workspaceId,
        scopes,
        approval_mode: approvalMode,
      }),
    onSuccess: (res) => onRedirect(res.redirect_url),
  })

  const invalid = !complete || framed || client.isError
  const status = approve.error instanceof ApiError ? approve.error.status : 0
  const failure =
    status === 402
      ? t('connect.planRequired')
      : status === 403
        ? t('connect.adminRequired')
        : approve.isError
          ? t('connect.failed')
          : ''

  const toggle = (scope: string) =>
    setScopes((prev) =>
      prev.includes(scope)
        ? prev.filter((s) => s !== scope)
        : PERMISSIONS.map(([s]) => s).filter((s) => s === scope || prev.includes(s)),
    )

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="d-card grid w-full max-w-md gap-4 p-6">
        <BrandMark size={44} />
        {invalid ? (
          <p role="alert" className="d-alert">
            {t('connect.invalidLink')}
          </p>
        ) : client.data ? (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              approve.mutate()
            }}
          >
            <div>
              <h1 className="m-0 text-xl font-extrabold tracking-tight">
                {t('connect.title', { name: client.data.client_name })}
              </h1>
              <p className="d-muted m-0 mt-1 text-xs break-all">
                {t('connect.returnsTo', { host: new URL(redirectUri).host })}
              </p>
            </div>

            <label className="d-label">
              {t('connect.workspace')}
              <select
                className="d-input"
                value={workspaceId}
                onChange={(e) => setPicked(e.target.value)}
              >
                {list.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </label>

            <fieldset className="m-0 grid gap-2 border-0 p-0 text-sm">
              <legend className="mb-2 p-0 text-xs font-semibold">{t('connect.allows')}</legend>
              {PERMISSIONS.map(([scope, label]) => (
                <label key={scope} className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={scopes.includes(scope)}
                    onChange={() => toggle(scope)}
                  />
                  <span>{t(label)}</span>
                </label>
              ))}
            </fieldset>

            <label className="d-row flex cursor-pointer items-start gap-2 p-3 text-xs">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={approvalMode}
                onChange={(e) => setApprovalMode(e.target.checked)}
              />
              <span>
                <strong className="block">{t('connect.askFirst')}</strong>
                <span className="d-muted">{t('connect.askFirstHint')}</span>
              </span>
            </label>

            {failure ? (
              <p role="alert" className="d-alert">
                {failure}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="d-btn d-btn-quiet"
                onClick={() => onRedirect(denyUrl(redirectUri, state))}
              >
                {t('connect.deny')}
              </button>
              <button
                type="submit"
                className="d-btn d-btn-primary"
                disabled={approve.isPending || workspaceId === '' || scopes.length === 0}
              >
                {t('connect.allow')}
              </button>
            </div>
          </form>
        ) : (
          <p className="d-muted m-0 text-sm" role="status">
            {t('common.loading')}
          </p>
        )}
      </div>
    </main>
  )
}
