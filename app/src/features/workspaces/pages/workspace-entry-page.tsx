import { useNavigate } from 'react-router'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { WorkspaceDialog } from '../components/workspace-dialog.tsx'

/** Landing spot after sign-in: only a modal to pick or create a workspace, no page of its own. */
export function WorkspaceEntryPage() {
  const navigate = useNavigate()
  const { workspaceId } = useWorkspace()
  return <WorkspaceDialog onClose={workspaceId === null ? undefined : () => navigate('/app')} />
}
