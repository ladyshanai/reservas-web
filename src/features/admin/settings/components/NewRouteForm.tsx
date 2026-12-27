import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, CardHeader } from '../../../../shared/ui'
import { useCreateRoute } from '../hooks/useRoutes'
import { routeSchema } from '../schemas'
import type { RouteValues } from '../types'
import { RouteFields } from './RouteFields'

export function NewRouteForm({ onRequestService }: { readonly onRequestService: string | null }) {
  const create = useCreateRoute()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<RouteValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: { name: '', origin: '', destination: '', onRequest: false },
  })
  const onSubmit = handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: () => reset(),
      onError: (error) => applyFieldErrors(error, ['name', 'origin', 'destination'], setError),
    }),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Nuevo recorrido"
        description="Después lo elegís al cargar horarios y precios."
      />
      <div className="flex flex-col gap-4">
        {create.isError && <Alert tone="error">{create.error.message}</Alert>}
        <RouteFields register={register} errors={errors} onRequestService={onRequestService} />
        <div className="flex justify-end">
          <Button type="submit" icon={Plus} isLoading={create.isPending}>
            Agregar recorrido
          </Button>
        </div>
      </div>
    </form>
  )
}
