import { classNames } from '../../../shared/ui/classNames'
import { companyInitials } from '../companyMark'
import { safeImageUrl } from '../hooks/useBrandTheme'
import type { PublicCompany } from '../types'

type LogoSize = 'sm' | 'md' | 'lg'

export interface CompanyLogoProps {
  readonly company: Pick<PublicCompany, 'name' | 'logoUrl'> | undefined
  readonly size?: LogoSize
}

const SIZE_CLASSES: Record<LogoSize, string> = {
  sm: 'size-8 text-xs',
  md: 'size-9 text-sm',
  lg: 'size-20 text-2xl',
}

/** The company's own logo when it uploaded one; otherwise its initials in its colors. */
export function CompanyLogo({ company, size = 'md' }: CompanyLogoProps) {
  const logoUrl = safeImageUrl(company?.logoUrl)
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className={classNames('shrink-0 rounded-lg object-contain', SIZE_CLASSES[size])}
      />
    )
  }
  const initials = company ? companyInitials(company.name) : ''
  return (
    <span
      aria-hidden="true"
      className={classNames(
        'flex shrink-0 items-center justify-center rounded-lg bg-brand-accent font-extrabold tracking-tight text-on-accent',
        SIZE_CLASSES[size],
      )}
    >
      {initials}
    </span>
  )
}
