import { Navigate } from 'react-router'
import { ADMIN_PATH } from '../features/admin'
import { useCurrentUser } from '../features/auth'
import { CustomerHomePage } from '../features/customer/CustomerHomePage'
import { LandingPage } from '../features/customer/LandingPage'
import { Alert } from '../shared/ui'

/** Visitors see the company's services; each role lands on its own home. */
export function HomeByRole() {
  const { data: user, isPending, isError, error } = useCurrentUser()
  if (isPending) return <p className="text-slate-600">Cargando…</p>
  if (isError) return <Alert tone="error">{error.message}</Alert>
  if (!user) return <LandingPage />
  return user.role === 'ADMIN' ? <Navigate to={ADMIN_PATH} replace /> : <CustomerHomePage />
}
