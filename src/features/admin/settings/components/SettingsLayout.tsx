import { Outlet } from 'react-router'
import { NavTabs, PageHeader } from '../../../../shared/ui'
import { SETTINGS_TABS } from '../paths'

export function SettingsLayout() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        isCompact
        title="Configuración"
        description="Administrá los servicios, los recorridos, los precios, los horarios, las reglas de reserva, los medios de pago, los datos de tu empresa y tu equipo."
      />
      <NavTabs label="Configuración" tabs={SETTINGS_TABS} />
      <Outlet />
    </div>
  )
}
