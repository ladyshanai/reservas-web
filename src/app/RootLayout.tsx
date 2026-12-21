import { Outlet } from 'react-router'
import { useBrandTheme, useCompany } from '../features/company'
import { ToastProvider } from '../shared/ui'

/**
 * Applies the company's name, icon and colors to every page (generic ones until they load).
 * The public, login and admin areas each bring their own layout below it; all share the toasts.
 */
export function RootLayout() {
  const { data: company } = useCompany()
  useBrandTheme(company)
  return (
    <ToastProvider>
      <Outlet />
    </ToastProvider>
  )
}
