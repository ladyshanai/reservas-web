import { NavLink } from 'react-router'
import { TABS_LIST_CLASSES, TABS_SCROLL_CLASSES, tabClasses } from './tabStyles'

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
    <nav aria-label={label} className={TABS_SCROLL_CLASSES}>
      <ul className={TABS_LIST_CLASSES}>
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink to={tab.to} className={({ isActive }) => tabClasses(isActive)}>
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
