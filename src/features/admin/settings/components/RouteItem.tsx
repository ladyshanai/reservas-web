import { Pencil, Power } from 'lucide-react'
import { useState } from 'react'
import { Alert, Badge, Button, ConfirmButton } from '../../../../shared/ui'
import { useUpdateRoute } from '../hooks/useRoutes'
import type { Route } from '../types'
import { EditRouteForm } from './EditRouteForm'

export interface RouteItemProps {
  readonly route: Route
  readonly onRequestService: string | null
}

/** One route with its actions. It is never deleted: past bookings keep it. */
export function RouteItem({ route, onRequestService }: RouteItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const update = useUpdateRoute(route)
  const { name, origin, destination, onRequest, active } = route
  // Without its ends the API does not take the route back: they are completed first.
  const isComplete = origin !== null && destination !== null
  const setActive = (nextActive: boolean) => {
    if (isComplete) update.mutate({ name, origin, destination, onRequest, active: nextActive })
  }

  return (
    <li aria-label={name} className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-col gap-2 @lg:flex-row @lg:items-center @lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="font-semibold break-words text-ink">{name}</h3>
            {onRequest && onRequestService && <Badge tone="brand">{onRequestService}</Badge>}
            {!active && <Badge>Inactivo</Badge>}
          </div>
          <p className="text-sm break-words text-ink-muted">
            {isComplete ? `${origin} → ${destination}` : 'Falta completar el origen y el destino.'}
          </p>
        </div>
        {!isEditing && (
          <div className="flex min-w-0 flex-wrap gap-2 @lg:justify-end">
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
              className="max-sm:w-auto"
              onClick={() => {
                update.reset()
                setIsEditing(true)
              }}
            >
              Editar
            </Button>
            {isComplete && active && (
              <ConfirmButton
                label="Desactivar"
                question="¿Desactivar este recorrido? No se va a poder elegir. Las reservas que ya lo tienen no cambian."
                confirmLabel="Sí, desactivar"
                variant="danger-ghost"
                icon={Power}
                className="max-sm:w-auto"
                isLoading={update.isPending}
                onConfirm={() => setActive(false)}
              />
            )}
            {isComplete && !active && (
              <Button
                size="sm"
                icon={Power}
                className="max-sm:w-auto"
                isLoading={update.isPending}
                onClick={() => setActive(true)}
              >
                Activar
              </Button>
            )}
          </div>
        )}
      </div>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      {isEditing && (
        <div className="rounded-lg border border-line bg-canvas p-4">
          <EditRouteForm
            route={route}
            onRequestService={onRequestService}
            onClose={() => setIsEditing(false)}
          />
        </div>
      )}
    </li>
  )
}
