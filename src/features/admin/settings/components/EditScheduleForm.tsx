import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatTime, formatWeekdayDate } from '../../../../shared/format/dates'
import { Alert, Button, FormSection } from '../../../../shared/ui'
import { conflictDetails } from '../conflictDetails'
import { useUpdateSchedule } from '../hooks/useSettings'
import { scheduleSchema, toScheduleValues, type ScheduleFormValues } from '../schemas'
import type { Schedule, ScheduleChange } from '../types'
import { ScheduleFields } from './ScheduleFields'

export interface EditScheduleFormProps {
  readonly schedule: Schedule
  readonly onDone: (change: ScheduleChange) => void
  readonly onCancel: () => void
}

export function EditScheduleForm({ schedule, onDone, onCancel }: EditScheduleFormProps) {
  const update = useUpdateSchedule(schedule.id)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      departureTime: schedule.departureTime ? formatTime(schedule.departureTime) : '',
      route: schedule.route ?? '',
      capacity: schedule.capacity === null ? '' : String(schedule.capacity),
    },
  })
  const conflict = conflictDetails(update.error)

  const onSubmit = handleSubmit((values) =>
    update.mutate(toScheduleValues(values), {
      onSuccess: onDone,
      onError: (error) => applyFieldErrors(error, ['departureTime', 'route', 'capacity'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <p className="text-sm text-ink-muted">
        Los cambios se aplican a todas las salidas futuras de este día.
      </p>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      {conflict && conflict.slots.length > 0 && (
        <Alert tone="warning" title="Salidas con más lugares vendidos que el cupo nuevo:">
          <ul>
            {conflict.slots.map((slot) => (
              <li key={slot.id} className="first-letter:uppercase">
                {formatWeekdayDate(slot.date)}, {formatTime(slot.departureTime)}: {slot.bookedSeats}{' '}
                vendidos
              </li>
            ))}
          </ul>
        </Alert>
      )}
      <FormSection columns={2}>
        <ScheduleFields
          fields={{
            departureTime: register('departureTime'),
            route: register('route'),
            capacity: register('capacity'),
          }}
          errors={errors}
        />
      </FormSection>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" className="whitespace-nowrap" isLoading={update.isPending}>
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
