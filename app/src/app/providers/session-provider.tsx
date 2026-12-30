import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { SESSION_EXPIRED_EVENT } from '../../lib/api/client.ts'
import { forgetToken, readToken, storeToken } from '../../lib/api/session.ts'
import {
  fetchCurrentUser,
  login,
  logout,
  type CurrentUser,
} from '../../features/auth/services/auth.service.ts'

type Status = 'loading' | 'signed-out' | 'signed-in'

interface SessionValue {
  readonly status: Status
  readonly user: CurrentUser | null
  readonly signIn: (email: string, password: string) => Promise<void>
  readonly signOut: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [status, setStatus] = useState<Status>(() =>
    readToken() === null ? 'signed-out' : 'loading',
  )

  useEffect(() => {
    if (readToken() === null) return
    fetchCurrentUser()
      .then((u) => {
        setUser(u)
        setStatus('signed-in')
      })
      .catch(() => {
        forgetToken()
        setStatus('signed-out')
      })
  }, [])

  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setStatus('signed-out')
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await login(email, password)
    storeToken(result.token)
    setUser(await fetchCurrentUser())
    setStatus('signed-in')
  }, [])

  const signOut = useCallback(async () => {
    try {
      await logout()
    } finally {
      forgetToken()
      setUser(null)
      setStatus('signed-out')
    }
  }, [])

  const value = useMemo(() => ({ status, user, signIn, signOut }), [status, user, signIn, signOut])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (value === null) throw new Error('useSession outside SessionProvider')
  return value
}
