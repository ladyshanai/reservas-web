import { useState } from 'react'
import { Alert, Card } from '../../../../shared/ui'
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
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offerings.data.length > 1 && (
        <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
      )}
      {offeringId !== null && (
        <>
          <Card>
            <h2 className="mb-2 text-lg font-bold">Horarios por día</h2>
            {schedules.isPending && <p className="text-slate-600">Cargando horarios…</p>}
            {schedules.isError && <Alert tone="error">{schedules.error.message}</Alert>}
            {schedules.data?.length === 0 && (
              <p className="text-slate-600">Este servicio no tiene horarios cargados.</p>
            )}
            <ul className="flex flex-col gap-2">
              {sorted.map((schedule) => (
                <ScheduleItem key={schedule.id} schedule={schedule} />
              ))}
            </ul>
          </Card>
          <Card>
            <NewScheduleForm key={offeringId} offeringId={offeringId} />
          </Card>
        </>
      )}
    </div>
  )
}
