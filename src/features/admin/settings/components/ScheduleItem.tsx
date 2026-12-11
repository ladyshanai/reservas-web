import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatLongDate, formatTime } from '../../../../shared/format/dates'
import { Alert, Button, ConfirmButton } from '../../../../shared/ui'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { conflictDetails } from '../conflictDetails'
import { useSetScheduleActive, useUpdateSchedule } from '../hooks/useSettings'
import { DAY_LABELS } from '../../../../shared/format/weekdays'
import { scheduleSchema, toScheduleValues, type ScheduleFormValues } from '../schemas'
import type { Schedule, ScheduleChange } from '../types'
import { ScheduleFields } from './ScheduleFields'

function describe(schedule: Schedule): string {
  const time = schedule.departureTime ? formatTime(schedule.departureTime) : 'hora a acordar'
  const capacity = schedule.capacity === null ? 'sin cupo' : `cupo ${schedule.capacity}`
  return [time, schedule.route, capacity].filter(Boolean).join(' · ')
}

function ChangeNotice({ change }: { readonly change: ScheduleChange }) {
  if (change.affectedBookings.length === 0) {
    return <Alert tone="success">Horario guardado.</Alert>
  }
  return (
    <Alert tone="info">
      <p className="font-semibold">Horario guardado. Avisales a estos clientes:</p>
      <AffectedBookingsList bookings={change.affectedBookings} />
    </Alert>
  )
}

function EditScheduleForm({
  schedule,
  onDone,
}: {
  readonly schedule: Schedule
  readonly onDone: (change: ScheduleChange) => void
}) {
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
    <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
      <p className="text-sm text-slate-600">
        Los cambios se aplican a todas las salidas futuras de este día.
      </p>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      {conflict && conflict.slots.length > 0 && (
        <Alert tone="info">
          <p className="font-semibold">Salidas con más lugares vendidos que el cupo nuevo:</p>
          <ul>
            {conflict.slots.map((slot) => (
              <li key={slot.id} className="first-letter:uppercase">
                {formatLongDate(slot.date)}, {formatTime(slot.departureTime)}: {slot.bookedSeats}{' '}
                vendidos
              </li>
            ))}
          </ul>
        </Alert>
      )}
      <ScheduleFields
        fields={{
          departureTime: register('departureTime'),
          route: register('route'),
          capacity: register('capacity'),
        }}
        errors={errors}
      />
      <Button type="submit" isLoading={update.isPending}>
        Guardar cambios
      </Button>
    </form>
  )
}

export function ScheduleItem({ schedule }: { readonly schedule: Schedule }) {
  const [isEditing, setIsEditing] = useState(false)
  const [lastChange, setLastChange] = useState<ScheduleChange | null>(null)
  const setActive = useSetScheduleActive(schedule.id)
  const title = `${DAY_LABELS[schedule.dayOfWeek]}: ${describe(schedule)}`

  return (
    <li aria-label={title} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{title}</p>
        {!schedule.active && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-sm">Inactivo</span>
        )}
      </div>

      {lastChange && <ChangeNotice change={lastChange} />}
      {setActive.isError && <Alert tone="error">{setActive.error.message}</Alert>}

      {isEditing ? (
        <>
          <EditScheduleForm
            schedule={schedule}
            onDone={(change) => {
              setLastChange(change)
              setIsEditing(false)
            }}
          />
          <Button variant="secondary" onClick={() => setIsEditing(false)}>
            Volver
          </Button>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setLastChange(null)
              setIsEditing(true)
            }}
          >
            Editar
          </Button>
          {schedule.active ? (
            <ConfirmButton
              label="Desactivar"
              question="¿Desactivar este horario? Se borran sus salidas futuras sin reservas; las que tienen reservas siguen en pie."
              confirmLabel="Sí, desactivar"
              isLoading={setActive.isPending}
              onConfirm={() => setActive.mutate(false, { onSuccess: setLastChange })}
            />
          ) : (
            <Button
              isLoading={setActive.isPending}
              onClick={() => setActive.mutate(true, { onSuccess: setLastChange })}
            >
              Activar
            </Button>
          )}
        </div>
      )}
    </li>
  )
}
