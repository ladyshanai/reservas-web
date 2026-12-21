import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Power } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatTime, formatWeekdayDate } from '../../../../shared/format/dates'
import { Alert, Badge, Button, ConfirmButton, FormSection } from '../../../../shared/ui'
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
    <Alert tone="warning" title="Horario guardado. Avisales a estos clientes:">
      <AffectedBookingsList bookings={change.affectedBookings} />
    </Alert>
  )
}

function EditScheduleForm({
  schedule,
  onDone,
  onCancel,
}: {
  readonly schedule: Schedule
  readonly onDone: (change: ScheduleChange) => void
  readonly onCancel: () => void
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
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" isLoading={update.isPending}>
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}

export function ScheduleItem({ schedule }: { readonly schedule: Schedule }) {
  const [isEditing, setIsEditing] = useState(false)
  const [lastChange, setLastChange] = useState<ScheduleChange | null>(null)
  const setActive = useSetScheduleActive(schedule.id)
  const title = `${DAY_LABELS[schedule.dayOfWeek]}: ${describe(schedule)}`

  return (
    <li aria-label={title} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <p className="font-semibold">{title}</p>
          {!schedule.active && <Badge>Inactivo</Badge>}
        </div>
        {!isEditing && (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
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
                variant="danger-ghost"
                icon={Power}
                isLoading={setActive.isPending}
                onConfirm={() => setActive.mutate(false, { onSuccess: setLastChange })}
              />
            ) : (
              <Button
                size="sm"
                icon={Power}
                isLoading={setActive.isPending}
                onClick={() => setActive.mutate(true, { onSuccess: setLastChange })}
              >
                Activar
              </Button>
            )}
          </div>
        )}
      </div>

      {lastChange && <ChangeNotice change={lastChange} />}
      {setActive.isError && <Alert tone="error">{setActive.error.message}</Alert>}

      {isEditing && (
        <div className="rounded-lg border border-line bg-canvas p-4">
          <EditScheduleForm
            schedule={schedule}
            onDone={(change) => {
              setLastChange(change)
              setIsEditing(false)
            }}
            onCancel={() => setIsEditing(false)}
          />
        </div>
      )}
    </li>
  )
}
