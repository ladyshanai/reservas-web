import { Pencil, Power } from 'lucide-react'
import { useState } from 'react'
import { formatTime } from '../../../../shared/format/dates'
import { DAY_LABELS } from '../../../../shared/format/weekdays'
import { Alert, Badge, Button, ConfirmButton } from '../../../../shared/ui'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { useSetScheduleActive } from '../hooks/useSettings'
import type { ScheduleKind } from '../scheduleKind'
import type { Route, Schedule, ScheduleChange } from '../types'
import { ConfirmScheduleDialog } from './ConfirmScheduleDialog'
import { EditScheduleForm } from './EditScheduleForm'

function timeOf(schedule: Schedule): string {
  return schedule.departureTime ? formatTime(schedule.departureTime) : 'Hora a acordar'
}

function capacityOf(schedule: Schedule): string | null {
  if (schedule.departureTime === null) {
    return schedule.capacity === null
      ? 'Sin límite de pasajeros'
      : `Hasta ${schedule.capacity} pasajeros`
  }
  return schedule.capacity === null ? null : `Cupo ${schedule.capacity}`
}

export interface ScheduleItemProps {
  readonly schedule: Schedule
  readonly kind: ScheduleKind
  readonly routes: readonly Route[]
}

/** One weekly schedule under its weekday: time, route and capacity, with its actions. */
export function ScheduleItem({ schedule, kind, routes }: ScheduleItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)
  const [lastChange, setLastChange] = useState<ScheduleChange | null>(null)
  const setActive = useSetScheduleActive(schedule.id)
  const deactivate = () =>
    setActive.mutate(false, {
      onSuccess: setLastChange,
      onSettled: () => setIsDeactivating(false),
    })
  const name = [timeOf(schedule), schedule.route, capacityOf(schedule)].filter(Boolean).join(' · ')

  return (
    <li
      aria-label={`${DAY_LABELS[schedule.dayOfWeek]}: ${name}`}
      className="flex flex-col gap-3 px-4 py-3"
    >
      <div className="flex flex-col gap-2 @lg:flex-row @lg:items-center @lg:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-lg font-semibold tabular-nums">{timeOf(schedule)}</p>
          {schedule.route && <p className="text-sm break-words text-ink">{schedule.route}</p>}
          <p className="text-sm text-ink-muted">{capacityOf(schedule)}</p>
          {!schedule.active && <Badge>Inactivo</Badge>}
        </div>
        {!isEditing && (
          <div className="flex min-w-0 flex-wrap gap-2 @lg:justify-end">
            <Button
              variant="secondary"
              size="sm"
              icon={Pencil}
              className="max-sm:w-auto"
              onClick={() => {
                setLastChange(null)
                setIsEditing(true)
              }}
            >
              Editar
            </Button>
            {!schedule.active ? (
              <Button
                size="sm"
                icon={Power}
                className="max-sm:w-auto"
                isLoading={setActive.isPending}
                onClick={() => setActive.mutate(true, { onSuccess: setLastChange })}
              >
                Activar
              </Button>
            ) : schedule.departureTime === null ? (
              // Its trips have no departure to look bookings up by, and none of them changes.
              <ConfirmButton
                label="Desactivar"
                question="¿Desactivar este día? No se va a poder reservar. Los viajes ya reservados siguen en pie."
                confirmLabel="Sí, desactivar"
                variant="danger-ghost"
                icon={Power}
                className="max-sm:w-auto"
                isLoading={setActive.isPending}
                onConfirm={deactivate}
              />
            ) : (
              <Button
                variant="danger-ghost"
                size="sm"
                icon={Power}
                className="max-sm:w-auto"
                onClick={() => {
                  setLastChange(null)
                  setIsDeactivating(true)
                }}
              >
                Desactivar
              </Button>
            )}
          </div>
        )}
      </div>

      {lastChange && lastChange.affectedBookings.length > 0 && (
        <Alert tone="warning" title="Horario guardado. Avisales a estos clientes:">
          <AffectedBookingsList bookings={lastChange.affectedBookings} />
        </Alert>
      )}
      {setActive.isError && <Alert tone="error">{setActive.error.message}</Alert>}

      <ConfirmScheduleDialog
        isOpen={isDeactivating}
        title="¿Desactivar este horario?"
        scheduleId={schedule.id}
        bookingsNote="Siguen en pie y su salida se hace igual, pero no se venden más lugares."
        confirmLabel="Sí, desactivar"
        confirmVariant="danger"
        isLoading={setActive.isPending}
        onConfirm={deactivate}
        onClose={() => setIsDeactivating(false)}
      >
        <p className="font-semibold">
          {DAY_LABELS[schedule.dayOfWeek]}: {name}
        </p>
        <p className="text-ink-muted">Se quitan sus salidas futuras sin reservas.</p>
      </ConfirmScheduleDialog>

      {isEditing && (
        <div className="rounded-lg border border-line bg-canvas p-4">
          <EditScheduleForm
            schedule={schedule}
            kind={kind}
            routes={routes}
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
