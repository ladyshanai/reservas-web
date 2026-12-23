import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatTime, formatWeekdayDate } from '../../../../shared/format/dates'
import { Alert, Button, FormSection } from '../../../../shared/ui'
import { conflictDetails } from '../conflictDetails'
import { useUpdateSchedule } from '../hooks/useSettings'
import { scheduleMove } from '../scheduleMove'
import { scheduleSchema, toScheduleValues, type ScheduleFormValues } from '../schemas'
import type { Schedule, ScheduleChange, ScheduleValues } from '../types'
import { ConfirmScheduleDialog } from './ConfirmScheduleDialog'
import { ScheduleFields } from './ScheduleFields'

export interface EditScheduleFormProps {
  readonly schedule: Schedule
  readonly onDone: (change: ScheduleChange) => void
  readonly onCancel: () => void
}

export function EditScheduleForm({ schedule, onDone, onCancel }: EditScheduleFormProps) {
  const hasFixedTime = schedule.departureTime !== null
  const update = useUpdateSchedule(schedule.id)
  /** Valid values that move the departures, waiting for the confirmation. */
  const [draft, setDraft] = useState<ScheduleValues | null>(null)
  const move = draft && scheduleMove(schedule, draft)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema(hasFixedTime)),
    defaultValues: {
      departureTime: schedule.departureTime ? formatTime(schedule.departureTime) : '',
      route: schedule.route ?? '',
      capacity: schedule.capacity === null ? '' : String(schedule.capacity),
    },
  })
  const conflict = conflictDetails(update.error)

  const save = (values: ScheduleValues) =>
    update.mutate(values, {
      onSuccess: onDone,
      onError: (error) => applyFieldErrors(error, ['departureTime', 'route', 'capacity'], setError),
      // An error shows on the form, behind the dialog.
      onSettled: () => setDraft(null),
    })
  const onSubmit = handleSubmit((formValues) => {
    const values = toScheduleValues(formValues)
    if (scheduleMove(schedule, values) === null) {
      save(values)
    } else {
      update.reset()
      setDraft(values)
    }
  })

  return (
    <>
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <p className="text-sm text-ink-muted">
          {hasFixedTime
            ? 'Los cambios se aplican a todas las salidas futuras de este horario.'
            : 'El máximo vale para las próximas reservas. Los viajes ya reservados no cambian.'}
        </p>
        {update.isError && <Alert tone="error">{update.error.message}</Alert>}
        {conflict && conflict.slots.length > 0 && (
          <Alert tone="warning" title="Salidas con más lugares vendidos que el cupo nuevo:">
            <ul>
              {conflict.slots.map((slot) => (
                <li key={slot.id} className="first-letter:uppercase">
                  {formatWeekdayDate(slot.date)}, {formatTime(slot.departureTime)}:{' '}
                  {slot.bookedSeats} vendidos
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
            hasFixedTime={hasFixedTime}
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
      <ConfirmScheduleDialog
        isOpen={move !== null}
        title="¿Cambiar este horario?"
        scheduleId={schedule.id}
        bookingsNote="Pasan al horario nuevo. Avisales a estos clientes: no les llega ningún mensaje."
        confirmLabel="Sí, cambiar"
        isLoading={update.isPending}
        onConfirm={() => draft && save(draft)}
        onClose={() => setDraft(null)}
      >
        {move && (
          <>
            <p>
              Ahora: <span className="font-semibold">{move.from}</span>
            </p>
            <p>
              Nuevo: <span className="font-semibold">{move.to}</span>
            </p>
            <p className="text-ink-muted">Se aplica a todas sus salidas futuras.</p>
          </>
        )}
      </ConfirmScheduleDialog>
    </>
  )
}
