import { Link } from 'react-router'
import { classNames } from '../../../shared/ui/classNames'
import { DEFAULT_TITLE } from '../hooks/useBrandTheme'
import type { PublicCompany } from '../types'
import { CompanyLogo } from './CompanyLogo'

export interface CompanyBrandProps {
  readonly company: PublicCompany | undefined
  /** Where the brand links to. */
  readonly to: string
  /** "inverse" for dark backgrounds (admin sidebar). */
  readonly tone?: 'default' | 'inverse'
  /** From lg up only the logo is seen (collapsed admin sidebar); the name is still read. */
  readonly isCollapsed?: boolean
}

/** Logo and name of the company, as a link. Its accessible name is the company's name. */
export function CompanyBrand({
  company,
  to,
  tone = 'default',
  isCollapsed = false,
}: CompanyBrandProps) {
  return (
    <Link
      to={to}
      className={classNames(
        'flex min-h-11 min-w-0 items-center gap-3 rounded-lg',
        isCollapsed && 'lg:w-11 lg:justify-center',
        tone === 'inverse' ? 'focus-ring-inverse text-ink-inverse' : 'focus-ring text-ink',
      )}
    >
      <CompanyLogo company={company} />
      <span
        className={classNames(
          'truncate text-base font-semibold tracking-tight',
          isCollapsed && 'lg:sr-only',
        )}
      >
        {company?.name ?? DEFAULT_TITLE}
      </span>
    </Link>
  )
}
