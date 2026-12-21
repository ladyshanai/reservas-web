import { Clock } from 'lucide-react'
import { useState } from 'react'
import { Alert, Card, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { useOfferings } from '../../../catalog'
import { useSchedules } from '../hooks/useSettings'
import { NewScheduleForm } from './NewScheduleForm'
import { OfferingSelect } from './OfferingSelect'
import { ScheduleItem } from './ScheduleItem'

export function SchedulesTab() {
  const offerings = useOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offeringId = chosenId ?? offerings.data?.[0]?.id ?? null
  const schedules = useSchedules(offeringId)
  const sorted = schedules.data
    ? [...schedules.data].sort(
        (a, b) =>
          a.dayOfWeek - b.dayOfWeek || (a.departureTime ?? '').localeCompare(b.departureTime ?? ''),
      )
    : []

  return (
    <div className="flex flex-col gap-6">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offerings.data.length > 1 && (
        <div className="max-w-xs">
          <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
        </div>
      )}
      {offeringId !== null && (
        <>
          <Card padding="lg">
            <CardHeader
              title="Horarios por día"
              description="Cada horario genera las salidas de ese día de la semana, con su cupo."
            />
            {schedules.isPending && <Spinner label="Cargando horarios…" />}
            {schedules.isError && <Alert tone="error">{schedules.error.message}</Alert>}
            {schedules.data?.length === 0 && (
              <EmptyState icon={Clock} title="Este servicio no tiene horarios cargados." />
            )}
            <ul className="flex flex-col divide-y divide-line">
              {sorted.map((schedule) => (
                <ScheduleItem key={schedule.id} schedule={schedule} />
              ))}
            </ul>
          </Card>
          <Card padding="lg">
            <NewScheduleForm key={offeringId} offeringId={offeringId} />
          </Card>
        </>
      )}
    </div>
  )
}
