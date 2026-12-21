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
}

/** Logo and name of the company, as a link. Its accessible name is the company's name. */
export function CompanyBrand({ company, to, tone = 'default' }: CompanyBrandProps) {
  return (
    <Link
      to={to}
      className={classNames(
        'flex min-h-11 min-w-0 items-center gap-3 rounded-lg',
        tone === 'inverse' ? 'focus-ring-inverse text-ink-inverse' : 'focus-ring text-ink',
      )}
    >
      <CompanyLogo company={company} />
      <span className="truncate text-base font-semibold tracking-tight">
        {company?.name ?? DEFAULT_TITLE}
      </span>
    </Link>
  )
}
