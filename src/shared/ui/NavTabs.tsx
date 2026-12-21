import { NavLink } from 'react-router'
import { classNames } from './classNames'

export interface NavTab {
  readonly to: string
  readonly label: string
}

export interface NavTabsProps {
  /** Accessible name of the navigation, e.g. "Configuración". */
  readonly label: string
  readonly tabs: readonly NavTab[]
}

/**
 * Tabs that are pages (each has its URL): a navigation with links, the current one marked with
 * aria-current and an underline. Scrolls sideways on narrow screens instead of wrapping.
 */
export function NavTabs({ label, tabs }: NavTabsProps) {
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink
              to={tab.to}
              className={({ isActive }) =>
                classNames(
                  'focus-ring -mb-px flex min-h-11 items-center rounded-t-lg border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors',
                  isActive
                    ? 'border-brand text-brand'
                    : 'border-transparent text-ink-muted hover:border-line-strong hover:text-ink',
                )
              }
            >
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
