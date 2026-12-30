import { useTranslation } from 'react-i18next'
import { Outlet, useLocation } from 'react-router'
import { AuthLayout } from '../components/auth-shell.tsx'

/**
 * Sign-in and account registration share one mounted Liquid Glass desk,
 * so switching tabs morphs only the inner stage without remounting the shell.
 */
export function AccountPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const mode = pathname === '/signup' || pathname === '/register' ? 'signup' : 'login'

  return (
    <AuthLayout title={t(`auth.pages.${mode}.title`)} subtitle={t(`auth.pages.${mode}.subtitle`)}>
      <Outlet />
    </AuthLayout>
  )
}
