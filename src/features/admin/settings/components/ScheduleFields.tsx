import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form'
import { SelectField, TextField, TimeField } from '../../../../shared/ui'
import type { RouteOption } from '../routeOptions'
import type { ScheduleKind } from '../scheduleKind'
import type { ScheduleFormValues } from '../schemas'

export interface ScheduleFieldsProps {
  /** register('departureTime'), register('routeId') and register('capacity') of the parent form. */
  readonly fields: Readonly<Record<keyof ScheduleFormValues, UseFormRegisterReturn>>
  readonly kind: ScheduleKind
  readonly routes: readonly RouteOption[]
  readonly errors: FieldErrors<ScheduleFormValues>
}

/** Time, route and capacity, the ones its service has: shared by the edit and the new schedule forms. */
export function ScheduleFields({ fields, kind, routes, errors }: ScheduleFieldsProps) {
  const { hasFixedTime, hasSeats } = kind
  return (
    <>
      {hasFixedTime && (
        <>
          <TimeField
            label="Hora de salida"
            error={errors.departureTime?.message}
            {...fields.departureTime}
          />
          <SelectField
            label="Recorrido"
            hint="Lo ven los clientes. Se cargan en la pestaña Recorridos."
            options={routes}
            error={errors.routeId?.message}
            {...fields.routeId}
          />
        </>
      )}
      {hasSeats && (
        <TextField
          label={hasFixedTime ? 'Cupo' : 'Máximo de pasajeros'}
          type="number"
          inputMode="numeric"
          min={1}
          hint={hasFixedTime ? 'Lugares por salida.' : 'Por viaje. Vacío: sin límite.'}
          error={errors.capacity?.message}
          {...fields.capacity}
        />
      )}
    </>
  )
}
