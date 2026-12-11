import { NavLink, Outlet } from 'react-router'
import { classNames } from '../../../../shared/ui/classNames'
import { BLOCKED_PERIODS_PATH, RATES_PATH, SCHEDULES_PATH } from '../paths'

const TABS = [
  { to: BLOCKED_PERIODS_PATH, label: 'Días bloqueados' },
  { to: RATES_PATH, label: 'Tarifas' },
  { to: SCHEDULES_PATH, label: 'Horarios y cupos' },
] as const

export function SettingsLayout() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Configuración</h1>
      <nav
        aria-label="Configuración"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-2"
      >
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              classNames(
                'flex min-h-11 items-center rounded-lg px-3',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                isActive ? 'bg-slate-200 font-semibold' : 'text-brand underline',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
