import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form'
import { TextField, TimeField } from '../../../../shared/ui'
import type { ScheduleFormValues } from '../schemas'

export interface ScheduleFieldsProps {
  /** register('departureTime'), register('route') and register('capacity') of the parent form. */
  readonly fields: Readonly<Record<keyof ScheduleFormValues, UseFormRegisterReturn>>
  /** False when the time is agreed per trip (exclusive): there is no time to ask for. */
  readonly hasFixedTime: boolean
  readonly errors: FieldErrors<ScheduleFormValues>
}

/** Time, route and capacity (only capacity without a fixed time): shared by the edit and the new schedule forms. */
export function ScheduleFields({ fields, hasFixedTime, errors }: ScheduleFieldsProps) {
  return (
    <>
      {hasFixedTime && (
        <>
          <TimeField
            label="Hora de salida"
            error={errors.departureTime?.message}
            {...fields.departureTime}
          />
          <TextField
            label="Recorrido"
            hint="De dónde a dónde va. Lo ven los clientes."
            maxLength={80}
            error={errors.route?.message}
            {...fields.route}
          />
        </>
      )}
      <TextField
        label={hasFixedTime ? 'Cupo' : 'Máximo de pasajeros'}
        type="number"
        inputMode="numeric"
        min={1}
        hint={hasFixedTime ? 'Lugares por salida.' : 'Por viaje. Vacío: sin límite.'}
        error={errors.capacity?.message}
        {...fields.capacity}
      />
    </>
  )
}
