import { CalendarX2 } from 'lucide-react'
import { Alert, EmptyState, Spinner } from '../../../shared/ui'
import type { ServiceCode } from '../../services'
import { departuresOf } from '../departures'
import { useAgenda } from '../hooks/useAdmin'
import { SlotActionsCard } from './SlotActionsCard'

export interface DayDeparturesProps {
  readonly date: string
  /** Only the departures of this service. */
  readonly offeringCode: ServiceCode
}

/** The departures one service has on a day, each with what the company can do with it. */
export function DayDepartures({ date, offeringCode }: DayDeparturesProps) {
  const agenda = useAgenda(date)
  const slots = agenda.data && departuresOf(agenda.data.slots, offeringCode)

  return (
    <div className="flex flex-col gap-3">
      {agenda.isPending && <Spinner label="Cargando salidas…" />}
      {agenda.isError && <Alert tone="error">{agenda.error.message}</Alert>}
      {slots?.length === 0 && (
        <EmptyState isCompact icon={CalendarX2} title="No hay salidas este día." />
      )}
      {slots?.map((item) => (
        <SlotActionsCard key={item.slot.id} item={item} />
      ))}
    </div>
  )
}
