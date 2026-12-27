import { formatWeekdayDate } from '../../../shared/format/dates'
import { Modal } from '../../../shared/ui'
import { DayDepartures, type DayDeparturesProps } from './DayDepartures'

export interface DayDeparturesDialogProps extends DayDeparturesProps {
  readonly isOpen: boolean
  readonly onClose: () => void
}

/** Departures of the chosen day in a modal, so the main view stays calendar + status + list. */
export function DayDeparturesDialog({ isOpen, onClose, ...day }: DayDeparturesDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      title={`Salidas del ${formatWeekdayDate(day.date)}`}
      description="Lo que podés hacer con cada salida de este día."
      onClose={onClose}
    >
      <DayDepartures {...day} />
    </Modal>
  )
}
