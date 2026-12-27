import { ExternalLink, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react'
import type { Ref } from 'react'
import { Link, NavLink } from 'react-router'
import { useIsAdmin } from '../../../auth'
import { CompanyBrand, useCompany } from '../../../company'
import { classNames } from '../../../../shared/ui/classNames'
import { useServiceVisibility } from '../../hooks/useAdminOfferings'
import { navigationFor } from '../../navigation'
import { ADMIN_PATH } from '../../paths'

export interface AdminSidebarProps {
  readonly id: string
  /** Mobile only: the sidebar is a drawer, shown when open. Always shown from lg up. */
  readonly isOpen: boolean
  readonly onClose: () => void
  /** Desktop only: just the icons, each name shows on hover or focus. */
  readonly isCollapsed: boolean
  readonly onToggleCollapsed: () => void
  readonly ref?: Ref<HTMLElement>
}

const ITEM_CLASSES =
  'group focus-ring-inverse relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors'
const IDLE_CLASSES = 'text-ink-inverse-muted hover:bg-white/10 hover:text-ink-inverse'

/**
 * Name of an item. In the collapsed sidebar the same text becomes a tooltip beside the icon, so
 * it still names the link for assistive technologies.
 */
function labelClasses(isCollapsed: boolean): string | undefined {
  return isCollapsed
    ? 'lg:pointer-events-none lg:absolute lg:left-full lg:z-10 lg:ml-3 lg:rounded-md lg:bg-surface-inverse lg:px-2.5 lg:py-1.5 lg:whitespace-nowrap lg:text-ink-inverse lg:opacity-0 lg:shadow-lg lg:transition-opacity lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100'
    : undefined
}

/** Dark sidebar of the panel: brand, sections grouped with icons, and a link to the public site. */
export function AdminSidebar({
  id,
  isOpen,
  onClose,
  isCollapsed,
  onToggleCollapsed,
  ref,
}: AdminSidebarProps) {
  const { data: company } = useCompany()
  // Until the services arrive only the sections every company has are there.
  const navigation = navigationFor(useServiceVisibility() ?? (() => false), useIsAdmin())
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose
  return (
    <aside
      id={id}
      ref={ref}
      aria-label="Menú del panel"
      className={classNames(
        'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-surface-inverse text-ink-inverse',
        isCollapsed ? 'lg:w-18' : 'lg:w-64',
        'duration-200 ease-standard lg:visible lg:translate-x-0',
        // Opening shows it at once (so focus can move into it) and slides it in; closing keeps it
        // visible until the slide out ends.
        isOpen
          ? 'visible translate-x-0 shadow-lg transition-[translate]'
          : 'invisible -translate-x-full transition-[translate,visibility]',
      )}
    >
      <div
        className={classNames(
          'flex h-14 items-center justify-between gap-2 px-4',
          isCollapsed && 'lg:px-3.5',
        )}
      >
        <CompanyBrand company={company} to={ADMIN_PATH} tone="inverse" isCollapsed={isCollapsed} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="focus-ring-inverse flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-inverse-muted transition-colors hover:bg-white/10 hover:text-ink-inverse lg:hidden"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <nav
        aria-label="Panel de administración"
        className={classNames(
          'flex-1 overflow-y-auto px-3 py-4',
          // Lets the names out of the narrow bar.
          isCollapsed && 'lg:overflow-visible',
        )}
      >
        {navigation.map((group) => (
          <div key={group.label} className="mb-5">
            <p
              id={`${id}-${group.label}`}
              className={classNames(
                'mb-2 px-3 text-xs font-semibold tracking-wider text-ink-inverse-muted uppercase',
                isCollapsed && 'lg:sr-only',
              )}
            >
              {group.label}
            </p>
            <ul aria-labelledby={`${id}-${group.label}`} className="flex flex-col gap-1">
              {group.sections.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      classNames(
                        ITEM_CLASSES,
                        isActive ? 'bg-brand text-on-brand shadow-sm' : IDLE_CLASSES,
                      )
                    }
                  >
                    <Icon aria-hidden className="size-5 shrink-0" />
                    <span className={labelClasses(isCollapsed)}>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-white/10 p-3">
        <Link to="/" className={classNames(ITEM_CLASSES, IDLE_CLASSES)}>
          <ExternalLink aria-hidden className="size-5 shrink-0" />
          <span className={labelClasses(isCollapsed)}>Ver sitio de reservas</span>
        </Link>
        <button
          type="button"
          onClick={onToggleCollapsed}
          className={classNames(ITEM_CLASSES, IDLE_CLASSES, 'max-lg:hidden')}
        >
          <ToggleIcon aria-hidden className="size-5 shrink-0" />
          <span className={labelClasses(isCollapsed)}>
            {isCollapsed ? 'Expandir menú' : 'Contraer menú'}
          </span>
        </button>
      </div>
    </aside>
  )
}
