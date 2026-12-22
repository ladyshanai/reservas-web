import { Outlet } from 'react-router'
import { NavTabs, PageHeader } from '../../../../shared/ui'
import { SETTINGS_TABS } from '../paths'

export function SettingsLayout() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        isCompact
        title="Configuración"
        description="Administrá la disponibilidad, los precios y los horarios de tus servicios."
      />
      <NavTabs label="Configuración" tabs={SETTINGS_TABS} />
      <Outlet />
    </div>
  )
}
