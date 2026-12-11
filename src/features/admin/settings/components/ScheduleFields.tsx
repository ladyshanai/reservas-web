import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form'
import { TextField } from '../../../../shared/ui'
import type { ScheduleFormValues } from '../schemas'

export interface ScheduleFieldsProps {
  /** register('departureTime'), register('route') and register('capacity') of the parent form. */
  readonly fields: Readonly<Record<keyof ScheduleFormValues, UseFormRegisterReturn>>
  readonly errors: FieldErrors<ScheduleFormValues>
}

/** Time, route and capacity: shared by the edit and the new schedule forms. */
export function ScheduleFields({ fields, errors }: ScheduleFieldsProps) {
  return (
    <>
      <TextField
        label="Hora de salida"
        type="time"
        hint="Dejala vacía si la hora se acuerda en cada viaje (exclusivo)."
        error={errors.departureTime?.message}
        {...fields.departureTime}
      />
      <TextField
        label="Recorrido"
        hint="Por ejemplo: Rojas a Capital."
        maxLength={80}
        error={errors.route?.message}
        {...fields.route}
      />
      <TextField
        label="Cupo"
        type="number"
        inputMode="numeric"
        min={1}
        hint="Lugares por salida (o pasajeros por viaje, en el exclusivo)."
        error={errors.capacity?.message}
        {...fields.capacity}
      />
    </>
  )
}
