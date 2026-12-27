import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button } from '../../../../shared/ui'
import { useUpdateRoute } from '../hooks/useRoutes'
import { routeSchema } from '../schemas'
import type { Route, RouteValues } from '../types'
import { RouteFields } from './RouteFields'

export interface EditRouteFormProps {
  readonly route: Route
  readonly onRequestService: string | null
  readonly onClose: () => void
}

export function EditRouteForm({ route, onRequestService, onClose }: EditRouteFormProps) {
  const update = useUpdateRoute(route)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RouteValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      name: route.name,
      origin: route.origin ?? '',
      destination: route.destination ?? '',
      onRequest: route.onRequest,
    },
  })
  const onSubmit = handleSubmit((values) =>
    update.mutate(
      { ...values, active: route.active },
      {
        onSuccess: onClose,
        onError: (error) => applyFieldErrors(error, ['name', 'origin', 'destination'], setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <p className="text-sm text-ink-muted">
        Si cambiás el nombre, las salidas que todavía no salieron muestran el nuevo.
      </p>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      <RouteFields register={register} errors={errors} onRequestService={onRequestService} />
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={update.isPending}>
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
