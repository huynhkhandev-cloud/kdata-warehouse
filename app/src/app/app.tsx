import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { AppShell } from '../components/layouts/app-shell.tsx'
import { DashboardShell } from '../components/layouts/dashboard-shell.tsx'
import { TopProgress } from '../components/ui/top-progress.tsx'
import { BrandLoader } from '../components/ui/brand-loader.tsx'
import {
  AccountPage,
  ForgotPasswordPage,
  InvitePage,
  LoginForm,
  ResetPasswordPage,
  SignupForm,
  VerifyEmailPage,
  safeReturnTo,
} from '../features/auth/index.ts'
import { AgentAccessPage, ConnectPage } from '../features/agent-access/index.ts'
import { LandingPage } from '../features/landing/index.ts'
import { PipelinesPage } from '../features/pipelines/index.ts'
import { SourcesPage } from '../features/sources/index.ts'
import {
  DashboardsPage,
  DatasetsPage,
  MembersPage,
  MetricsPage,
  OverviewPage,
  UsagePage,
  WorkspaceEntryPage,
} from '../features/workspaces/index.ts'
import { SessionProvider, useSession } from './providers/session-provider.tsx'
import { ThemeProvider } from './providers/theme-provider.tsx'
import { WorkspaceProvider, useWorkspace } from './providers/workspace-provider.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useSession()
  const location = useLocation()

  if (status === 'loading') {
    return <BrandLoader />
  }

  if (status === 'signed-out') {
    const next = encodeURIComponent(`${location.pathname}${location.search}`)
    return <Navigate to={`/login?next=${next}`} replace />
  }

  return <>{children}</>
}

function GuestOnlyRoute() {
  const { status } = useSession()
  const [params] = useSearchParams()

  if (status === 'loading') {
    return <BrandLoader />
  }

  if (status === 'signed-in') {
    const dest = safeReturnTo(params.get('next') ?? params.get('returnTo'))
    return <Navigate to={dest} replace />
  }

  return <Outlet />
}

/** Old /workspaces/:id links: select that workspace and open the app. */
function LegacyWorkspaceRedirect() {
  const { workspaceId = '' } = useParams()
  const { select } = useWorkspace()
  useEffect(() => {
    select(workspaceId)
  }, [select, workspaceId])
  return <Navigate to="/app" replace />
}

function RegisterAliasRedirect() {
  const location = useLocation()
  return (
    <Navigate
      to={{ pathname: '/signup', search: location.search }}
      state={location.state}
      replace
    />
  )
}

function LandingRoute() {
  const navigate = useNavigate()
  const { status } = useSession()

  return (
    <LandingPage
      onLaunchWorkspace={() => {
        navigate(status === 'signed-in' ? '/workspaces' : '/signup')
      }}
      onLogin={() => {
        navigate(status === 'signed-in' ? '/workspaces' : '/login')
      }}
    />
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SessionProvider>
          <TopProgress />
          <WorkspaceProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingRoute />} />

                <Route element={<GuestOnlyRoute />}>
                  <Route element={<AccountPage />}>
                    <Route path="/login" element={<LoginForm />} />
                    <Route path="/signup" element={<SignupForm />} />
                    <Route path="/register" element={<RegisterAliasRedirect />} />
                  </Route>
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                </Route>

                <Route
                  path="/connect"
                  element={
                    <RequireAuth>
                      <ConnectPage />
                    </RequireAuth>
                  }
                />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/invite/:token" element={<InvitePage />} />

                <Route
                  element={
                    <RequireAuth>
                      <AppShell />
                    </RequireAuth>
                  }
                >
                  <Route path="/workspaces" element={<WorkspaceEntryPage />} />
                  <Route path="/workspaces/:workspaceId" element={<LegacyWorkspaceRedirect />} />
                </Route>
                <Route
                  path="/app"
                  element={
                    <RequireAuth>
                      <DashboardShell />
                    </RequireAuth>
                  }
                >
                  <Route index element={<OverviewPage />} />
                  <Route path="sources" element={<SourcesPage />} />
                  <Route path="pipelines" element={<PipelinesPage />} />
                  <Route path="datasets" element={<DatasetsPage />} />
                  <Route path="metrics" element={<MetricsPage />} />
                  <Route path="dashboards" element={<DashboardsPage />} />
                  <Route path="members" element={<MembersPage />} />
                  <Route path="agent-access" element={<AgentAccessPage />} />
                  <Route path="usage" element={<UsagePage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </WorkspaceProvider>
        </SessionProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
