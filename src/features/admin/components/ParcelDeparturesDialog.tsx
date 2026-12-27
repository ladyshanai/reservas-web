import { useState } from 'react'
import { isIsoDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { DateField, Modal } from '../../../shared/ui'
import { OFFERING_CODES } from '../../catalog'
import { DayDepartures } from './DayDepartures'

export interface ParcelDeparturesDialogProps {
  readonly isOpen: boolean
  readonly onClose: () => void
}

/** The own departures of the parcels, day by day: they have no calendar page like door to door. */
export function ParcelDeparturesDialog({ isOpen, onClose }: ParcelDeparturesDialogProps) {
  const today = useToday()
  const [date, setDate] = useState(today)
  return (
    <Modal
      isOpen={isOpen}
      title="Salidas de paquetes"
      description="Elegí el día para ver sus salidas y cerrar las que ya no reciben paquetes."
      onClose={onClose}
    >
      <DateField label="Día" value={date} onChange={setDate} />
      {isIsoDate(date) && <DayDepartures date={date} offeringCode={OFFERING_CODES.PARCEL} />}
    </Modal>
  )
}
