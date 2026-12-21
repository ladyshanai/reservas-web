import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export interface BackLinkProps {
  readonly to: string
  readonly children: string
}

/** Small "back" link above a page title. */
export function BackLink({ to, children }: BackLinkProps) {
  return (
    <Link
      to={to}
      className="focus-ring -ml-1 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-4" />
      {children}
    </Link>
  )
}
