import { Link, Outlet, useLocation } from 'react-router'
import { ADMIN_PATH } from '../features/admin'
import { LOGIN_PATH, UserMenu } from '../features/auth'
import { CompanyLogo, DEFAULT_TITLE, useBrandTheme, useCompany } from '../features/company'
import { MY_BOOKING_PATH } from '../shared/routing/paths'
import { AppLayout } from '../shared/ui'

const HEADER_LINK_CLASSES =
  'shrink-0 rounded-lg border border-white/70 px-3 py-1.5 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

/**
 * Every page carries the company's name, logo and colors (generic ones until they load).
 * Customers get a "Mi reserva" link; the company's area gets the user menu instead, so the
 * public pages never ask for a session.
 */
export function RootLayout() {
  const { data: company } = useCompany()
  const { pathname } = useLocation()
  useBrandTheme(company)
  const isAdminArea = pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`)
  return (
    <AppLayout
      title={company?.name ?? DEFAULT_TITLE}
      logo={<CompanyLogo company={company} />}
      homePath={isAdminArea && pathname !== LOGIN_PATH ? ADMIN_PATH : '/'}
      actions={
        isAdminArea ? (
          <UserMenu />
        ) : (
          <Link to={MY_BOOKING_PATH} className={HEADER_LINK_CLASSES}>
            Mi reserva
          </Link>
        )
      }
    >
      <Outlet />
    </AppLayout>
  )
}
