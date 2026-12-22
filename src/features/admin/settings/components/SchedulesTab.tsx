import { Clock, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { DAY_LABELS } from '../../../../shared/format/weekdays'
import { Alert, Button, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { useOfferings } from '../../../catalog'
import { useSchedules } from '../hooks/useSettings'
import { groupByWeekday } from '../scheduleGroups'
import { NewScheduleForm } from './NewScheduleForm'
import { OfferingSelect } from './OfferingSelect'
import { ScheduleItem } from './ScheduleItem'
import { SettingsColumns } from './SettingsColumns'

export function SchedulesTab() {
  const offerings = useOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offeringId = chosenId ?? offerings.data?.[0]?.id ?? null
  const schedules = useSchedules(offeringId)
  const newSchedule = useRef<HTMLDivElement>(null)

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offerings.data.length > 1 && offeringId !== null && (
        <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
      )}
      {offeringId !== null && (
        <SettingsColumns
          list={
            <>
              <CardHeader
                title="Horarios por día"
                description="Cada horario genera las salidas de ese día de la semana, con su cupo."
                actions={
                  // Below lg the form is under the whole week: this goes straight to it.
                  <Button
                    variant="secondary"
                    icon={Plus}
                    className="lg:hidden"
                    onClick={() => newSchedule.current?.querySelector('select')?.focus()}
                  >
                    Nuevo horario
                  </Button>
                }
              />
              {schedules.isPending && <Spinner label="Cargando horarios…" />}
              {schedules.isError && <Alert tone="error">{schedules.error.message}</Alert>}
              {schedules.data?.length === 0 && (
                <EmptyState
                  isCompact
                  icon={Clock}
                  title="Este servicio no tiene horarios cargados."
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
            <div ref={newSchedule}>
              <NewScheduleForm key={offeringId} offeringId={offeringId} />
            </div>
          }
        />
      )}
    </div>
  )
}
