import { ExternalLink, X } from 'lucide-react'
import type { Ref } from 'react'
import { Link, NavLink } from 'react-router'
import { CompanyBrand, useCompany } from '../../../company'
import { classNames } from '../../../../shared/ui/classNames'
import { ADMIN_NAVIGATION } from '../../navigation'
import { ADMIN_PATH } from '../../paths'

export interface AdminSidebarProps {
  readonly id: string
  /** Mobile only: the sidebar is a drawer, shown when open. Always shown from lg up. */
  readonly isOpen: boolean
  readonly onClose: () => void
  readonly ref?: Ref<HTMLElement>
}

const ITEM_CLASSES =
  'focus-ring-inverse flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors'

/** Dark sidebar of the panel: brand, sections grouped with icons, and a link to the public site. */
export function AdminSidebar({ id, isOpen, onClose, ref }: AdminSidebarProps) {
  const { data: company } = useCompany()
  return (
    <aside
      id={id}
      ref={ref}
      aria-label="Menú del panel"
      className={classNames(
        'fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-surface-inverse text-ink-inverse',
        'duration-200 ease-standard lg:visible lg:translate-x-0',
        // Opening shows it at once (so focus can move into it) and slides it in; closing keeps it
        // visible until the slide out ends.
        isOpen
          ? 'visible translate-x-0 shadow-lg transition-[translate]'
          : 'invisible -translate-x-full transition-[translate,visibility]',
      )}
    >
      <div className="flex h-16 items-center justify-between gap-2 px-4">
        <CompanyBrand company={company} to={ADMIN_PATH} tone="inverse" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="focus-ring-inverse flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-inverse-muted transition-colors hover:bg-white/10 hover:text-ink-inverse lg:hidden"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>

      <nav aria-label="Panel de administración" className="flex-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAVIGATION.map((group) => (
          <div key={group.label} className="mb-6">
            <p
              id={`${id}-${group.label}`}
              className="mb-2 px-3 text-xs font-semibold tracking-wider text-ink-inverse-muted uppercase"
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
                        isActive
                          ? 'bg-brand text-on-brand shadow-sm'
                          : 'text-ink-inverse-muted hover:bg-white/10 hover:text-ink-inverse',
                      )
                    }
                  >
                    <Icon aria-hidden className="size-5 shrink-0" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/"
          className={classNames(
            ITEM_CLASSES,
            'text-ink-inverse-muted hover:bg-white/10 hover:text-ink-inverse',
          )}
        >
          <ExternalLink aria-hidden className="size-5 shrink-0" />
          Ver sitio de reservas
        </Link>
      </div>
    </aside>
  )
}
