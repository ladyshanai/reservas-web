import { formatLongDate } from '../../../shared/format/dates'
import { Alert, Modal } from '../../../shared/ui'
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
    <Modal isOpen={isOpen} title={`Salidas del ${formatLongDate(date)}`} onClose={onClose}>
      {agenda.isPending && <p className="text-slate-600">Cargando salidas…</p>}
      {agenda.isError && <Alert tone="error">{agenda.error.message}</Alert>}
      {agenda.data?.slots.length === 0 && (
        <p className="text-slate-600">No hay salidas este día.</p>
      )}
      {agenda.data?.slots.map((item) => (
        <SlotActionsCard key={item.slot.id} item={item} />
      ))}
    </Modal>
  )
}
