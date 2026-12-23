import { Clock, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { DAY_LABELS } from '../../../../shared/format/weekdays'
import { Alert, Button, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { OFFERING_CODES, useOfferings } from '../../../catalog'
import { useSchedules } from '../hooks/useSettings'
import { groupByWeekday } from '../scheduleGroups'
import { NewScheduleForm } from './NewScheduleForm'
import { OfferingSelect } from './OfferingSelect'
import { ScheduleItem } from './ScheduleItem'
import { SettingsColumns } from './SettingsColumns'

export function SchedulesTab() {
  const offerings = useOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offering = offerings.data?.find(({ id }) => id === chosenId) ?? offerings.data?.[0] ?? null
  const offeringId = offering?.id ?? null
  const hasFixedTime = offering?.code !== OFFERING_CODES.EXCLUSIVE
  const isParcel = offering?.code === OFFERING_CODES.PARCEL
  const schedules = useSchedules(offeringId)
  const hasSchedules = schedules.data !== undefined && schedules.data.length > 0
  const newSchedule = useRef<HTMLDivElement>(null)

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offerings.data.length > 1 && offeringId !== null && (
        <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
      )}
      {isParcel && (
        <Alert tone="info">
          Los paquetes viajan en las salidas de Puerta a puerta. Para cambiar cuándo salen, editá
          los horarios de ese servicio.
        </Alert>
      )}
      {/* A parcel rule saved before this limit is still listed, so it can be deactivated. */}
      {offeringId !== null && (!isParcel || hasSchedules) && (
        <SettingsColumns
          list={
            <>
              <CardHeader
                title={hasFixedTime ? 'Horarios por día' : 'Días habilitados'}
                description={
                  hasFixedTime
                    ? 'Cada horario genera las salidas de ese día de la semana, con su cupo.'
                    : 'Qué días de la semana se puede reservar un viaje. La hora la elige el cliente.'
                }
                actions={
                  // Below lg the form is under the whole week: this goes straight to it.
                  !isParcel && (
                    <Button
                      variant="secondary"
                      icon={Plus}
                      className="lg:hidden"
                      onClick={() => newSchedule.current?.querySelector('select')?.focus()}
                    >
                      {hasFixedTime ? 'Nuevo horario' : 'Habilitar un día'}
                    </Button>
                  )
                }
              />
              {schedules.isPending && <Spinner label="Cargando horarios…" />}
              {schedules.isError && <Alert tone="error">{schedules.error.message}</Alert>}
              {schedules.data?.length === 0 && (
                <EmptyState
                  isCompact
                  icon={Clock}
                  title={
                    hasFixedTime
                      ? 'Este servicio no tiene horarios cargados.'
                      : 'No hay días habilitados: no se puede reservar.'
                  }
                />
              )}
              <div className="flex flex-col gap-4">
                {groupByWeekday(schedules.data ?? []).map(({ day, schedules: daySchedules }) => (
                  <section key={day} aria-labelledby={`schedules-${day}`}>
                    <h3 id={`schedules-${day}`} className="mb-1.5 text-sm font-semibold text-ink">
                      {DAY_LABELS[day]}
                    </h3>
                    <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                      {daySchedules.map((schedule) => (
                        <ScheduleItem key={schedule.id} schedule={schedule} />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          }
          form={
            !isParcel && (
              <div ref={newSchedule}>
                <NewScheduleForm
                  key={offeringId}
                  offeringId={offeringId}
                  hasFixedTime={hasFixedTime}
                />
              </div>
            )
          }
        />
      )}
    </div>
  )
}
