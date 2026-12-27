import { Clock, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { DAY_LABELS } from '../../../../shared/format/weekdays'
import { Alert, Button, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { useAdminOfferings, useOperationalOfferings } from '../../hooks/useAdminOfferings'
import { useRoutes } from '../hooks/useRoutes'
import { useSchedules } from '../hooks/useSettings'
import { groupByWeekday } from '../scheduleGroups'
import { scheduleKindOf } from '../scheduleKind'
import { NewScheduleForm } from './NewScheduleForm'
import { NoServices } from './NoServices'
import { OfferingSelect } from './OfferingSelect'
import { ScheduleItem } from './ScheduleItem'
import { SettingsColumns } from './SettingsColumns'

export function SchedulesTab() {
  const offerings = useOperationalOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offering = offerings.data?.find(({ id }) => id === chosenId) ?? offerings.data?.[0] ?? null
  const offeringId = offering?.id ?? null
  /** The service whose departures it uses, if it has none of its own. */
  const base = useAdminOfferings().data?.find(({ id }) => id === offering?.baseOfferingId)
  const isShared = offering !== null && offering.baseOfferingId !== null
  const kind = scheduleKindOf(offering ?? { code: '' })
  const { hasFixedTime, hasSeats } = kind
  const routes = useRoutes()
  const schedules = useSchedules(offeringId)
  const hasSchedules = schedules.data !== undefined && schedules.data.length > 0
  const newSchedule = useRef<HTMLDivElement>(null)

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {routes.isError && <Alert tone="error">{routes.error.message}</Alert>}
      {offerings.data?.length === 0 && <NoServices />}
      {offerings.data && offerings.data.length > 1 && offeringId !== null && (
        <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
      )}
      {isShared && (
        <Alert tone="info">
          Los paquetes viajan en las salidas de {base?.name ?? 'otro servicio'}. Para cambiar cuándo
          salen, editá los horarios de ese servicio.
        </Alert>
      )}
      {/* A parcel rule saved before this limit is still listed, so it can be deactivated. */}
      {offeringId !== null && routes.data && (!isShared || hasSchedules) && (
        <SettingsColumns
          list={
            <>
              <CardHeader
                title={hasFixedTime ? 'Horarios por día' : 'Días habilitados'}
                description={
                  hasFixedTime
                    ? `Cada horario genera las salidas de ese día de la semana${hasSeats ? ', con su cupo' : ''}.`
                    : 'Qué días de la semana se puede reservar un viaje. La hora la elige el cliente.'
                }
                actions={
                  // Below lg the form is under the whole week: this goes straight to it.
                  !isShared && (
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
                        <ScheduleItem
                          key={schedule.id}
                          schedule={schedule}
                          kind={kind}
                          routes={routes.data}
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          }
          form={
            !isShared && (
              <div ref={newSchedule}>
                <NewScheduleForm
                  key={offeringId}
                  offeringId={offeringId}
                  kind={kind}
                  routes={routes.data}
                />
              </div>
            )
          }
        />
      )}
    </div>
  )
}
