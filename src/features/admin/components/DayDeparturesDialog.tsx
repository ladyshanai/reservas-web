import { formatWeekdayDate } from '../../../shared/format/dates'
import { CalendarX2 } from 'lucide-react'
import { Alert, EmptyState, Modal, Spinner } from '../../../shared/ui'
import { useAgenda } from '../hooks/useAdmin'
import { SlotActionsCard } from './SlotActionsCard'

export interface DayDeparturesDialogProps {
  readonly date: string
  readonly isOpen: boolean
  readonly onClose: () => void
}

/** Departures of the chosen day in a modal, so the main view stays calendar + status + list. */
export function DayDeparturesDialog({ date, isOpen, onClose }: DayDeparturesDialogProps) {
  const agenda = useAgenda(date, isOpen)

  return (
    <Modal
      isOpen={isOpen}
      title={`Salidas del ${formatWeekdayDate(date)}`}
      description="Podés dejar de recibir paquetes en una salida o cancelarla."
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        {agenda.isPending && <Spinner label="Cargando salidas…" />}
        {agenda.isError && <Alert tone="error">{agenda.error.message}</Alert>}
        {agenda.data?.slots.length === 0 && (
          <EmptyState isCompact icon={CalendarX2} title="No hay salidas este día." />
        )}
        {agenda.data?.slots.map((item) => (
          <SlotActionsCard key={item.slot.id} item={item} />
        ))}
      </div>
    </Modal>
  )
}
