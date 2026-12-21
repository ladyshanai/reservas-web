import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { classNames } from './classNames'

export interface Crumb {
  readonly label: string
  /** Without it the crumb is plain text (a group, or the current page). */
  readonly to?: string
}

export interface BreadcrumbsProps {
  readonly items: readonly Crumb[]
  readonly className?: string
}

/** Where the user is; the last item is the current page. */
export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  return (
    <nav aria-label="Ruta de navegación" className={className}>
      <ol className="flex min-w-0 items-center gap-1.5 text-sm text-ink-muted">
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1
          return (
            // Phones only show the current page: the sidebar already leads to the sections.
            <li
              key={item.label}
              className={classNames(
                'min-w-0 items-center gap-1.5',
                isCurrent ? 'flex' : 'hidden sm:flex',
              )}
            >
              {index > 0 && (
                <ChevronRight
                  aria-hidden
                  className="hidden size-4 shrink-0 text-ink-subtle sm:block"
                />
              )}
              {isCurrent ? (
                <span aria-current="page" className="truncate font-medium text-ink">
                  {item.label}
                </span>
              ) : item.to ? (
                <Link
                  to={item.to}
                  className="focus-ring inline-flex min-h-11 min-w-0 items-center rounded transition-colors hover:text-ink"
                >
                  <span className="truncate">{item.label}</span>
                </Link>
              ) : (
                <span className="truncate">{item.label}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
