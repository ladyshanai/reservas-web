import { Route as RouteIcon } from 'lucide-react'
import { Alert, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { OFFERING_CODES } from '../../../catalog'
import { useOperationalOfferings } from '../../hooks/useAdminOfferings'
import { useRoutes } from '../hooks/useRoutes'
import { NewRouteForm } from './NewRouteForm'
import { RouteItem } from './RouteItem'
import { SettingsColumns } from './SettingsColumns'

/** "Recorridos": where the company goes. Schedules, prices and exclusive trips choose from here. */
export function RoutesTab() {
  const routes = useRoutes()
  const offerings = useOperationalOfferings()
  const onRequestService =
    offerings.data?.find(({ code }) => code === OFFERING_CODES.EXCLUSIVE)?.name ?? null

  return (
    <SettingsColumns
      list={
        <>
          <CardHeader
            title="Recorridos de tu empresa"
            description="De dónde a dónde va cada salida. Los elegís al cargar horarios y precios."
          />
          {routes.isPending && <Spinner label="Cargando recorridos…" />}
          {routes.isError && <Alert tone="error">{routes.error.message}</Alert>}
          {routes.data?.length === 0 && (
            <EmptyState isCompact icon={RouteIcon} title="Todavía no hay recorridos cargados." />
          )}
          {routes.data && routes.data.length > 0 && (
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
              {routes.data.map((route) => (
                <RouteItem key={route.id} route={route} onRequestService={onRequestService} />
              ))}
            </ul>
          )}
        </>
      }
      form={<NewRouteForm onRequestService={onRequestService} />}
    />
  )
}
