import { Outlet } from 'react-router'
import { CompanyLogo, DEFAULT_TITLE, useBrandTheme, useCompany } from '../features/company'
import { AppLayout } from '../shared/ui'

/** Every page carries the company's name, logo and colors (generic ones until they load). */
export function RootLayout() {
  const { data: company } = useCompany()
  useBrandTheme(company)
  return (
    <AppLayout title={company?.name ?? DEFAULT_TITLE} logo={<CompanyLogo company={company} />}>
      <Outlet />
    </AppLayout>
  )
}
