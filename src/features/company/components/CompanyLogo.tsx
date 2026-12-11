import { companyInitials } from '../companyMark'
import { safeLogoUrl } from '../hooks/useBrandTheme'
import type { PublicCompany } from '../types'

export interface CompanyLogoProps {
  readonly company: PublicCompany | undefined
}

/** The company's own logo when it uploaded one; otherwise its initials in its colors. */
export function CompanyLogo({ company }: CompanyLogoProps) {
  const logoUrl = safeLogoUrl(company?.logoUrl)
  if (logoUrl) {
    return <img src={logoUrl} alt="" className="size-8 rounded object-contain" />
  }
  const initials = company ? companyInitials(company.name) : ''
  if (!initials) {
    return <span aria-hidden="true" className="size-3 rounded-full bg-brand-accent" />
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-8 items-center justify-center rounded-lg bg-brand-accent text-sm font-extrabold text-brand"
    >
      {initials}
    </span>
  )
}
