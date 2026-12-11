import { NavLink, Outlet } from 'react-router'
import { classNames } from '../../../shared/ui/classNames'
import { LogoutButton } from '../../auth'
import { ADMIN_EXCLUSIVE_TRIPS_PATH, ADMIN_PARCELS_PATH, ADMIN_PATH } from '../paths'
import { SETTINGS_PATH } from '../settings/paths'

const LINKS = [
  { to: ADMIN_PATH, label: 'Agenda', end: true },
  { to: ADMIN_PARCELS_PATH, label: 'Paquetes', end: false },
  { to: ADMIN_EXCLUSIVE_TRIPS_PATH, label: 'Exclusivos', end: false },
  { to: SETTINGS_PATH, label: 'Configuración', end: false },
] as const

/** Company panel: section menu on top, the chosen section below. */
export function AdminLayout() {
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Panel de administración" className="flex flex-wrap items-center gap-2">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              classNames(
                'flex min-h-11 items-center rounded-lg px-3 font-semibold',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                isActive ? 'bg-brand text-white' : 'border border-brand bg-white text-brand',
              )
            }
          >
            {link.label}
          </NavLink>
        ))}
        <div className="ml-auto">
          <LogoutButton />
        </div>
      </nav>
      <Outlet />
    </div>
  )
}
