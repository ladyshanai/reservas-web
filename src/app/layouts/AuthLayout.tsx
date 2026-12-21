import { Outlet } from 'react-router'
import { CompanyBrand, useCompany } from '../../features/company'

/** Company login: a centered card with the brand above, no public or admin navigation. */
export function AuthLayout() {
  const { data: company } = useCompany()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <CompanyBrand company={company} to="/" />
      <div className="w-full max-w-sm">
        <Outlet />
      </div>
    </main>
  )
}
