import { Outlet, ScrollRestoration } from 'react-router'
import { useBrandTheme, useCompany } from '../features/company'
import { ApiError } from '../shared/api'
import { findCompanySlug } from '../shared/config/company'
import { ToastProvider } from '../shared/ui'
import { usePageTitle } from './hooks/usePageTitle'
import { UnknownCompanyPage } from './UnknownCompanyPage'

/** Every page belongs to the company of the address; without one there is nothing to show. */
export function RootLayout() {
  return findCompanySlug() === null ? <UnknownCompanyPage /> : <CompanyPages />
}

/**
 * Applies the company's name, icon and colors to every page (generic ones until they load).
 * The public, login and admin areas each bring their own layout below it; all share the toasts.
 */
function CompanyPages() {
  const { data: company, error } = useCompany()
  useBrandTheme(company)
  usePageTitle(company?.name)
  if (error instanceof ApiError && error.status === 404) return <UnknownCompanyPage />
  return (
    <ToastProvider>
      <Outlet />
      <ScrollRestoration />
    </ToastProvider>
  )
}
