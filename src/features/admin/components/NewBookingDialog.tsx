import { useCallback, useState } from 'react'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import type { DateRange } from '../../../shared/booking/calendar'
import { formatWeekdayDate } from '../../../shared/format/dates'
import { Alert, Button, Modal, Spinner } from '../../../shared/ui'
import { DayBooking } from '../../bookings'
import { catalogKeys, getOfferingCalendar, OfferingPicker, OFFERING_CODES } from '../../catalog'
import { useCreateManualBooking } from '../hooks/useAdmin'
import { useBookableOfferings } from '../hooks/useAdminOfferings'
import type { ManualBooking } from '../types'
import { NewBookingResult } from './NewBookingResult'

export interface NewBookingDialogProps {
  /** Day already chosen in the page, or null to start by choosing one. */
  readonly initialDate: string | null
  readonly isOpen: boolean
  readonly onClose: () => void
  /** Closes the dialog and shows the day of the new booking. */
  readonly onShowDay: (isoDate: string) => void
}

/** "Nueva reserva": the company books for a customer who called, wrote or came in person. */
export function NewBookingDialog({
  initialDate,
  isOpen,
  onClose,
  onShowDay,
}: NewBookingDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      title="Nueva reserva"
      description="Para un cliente que reserva por teléfono, WhatsApp o en persona."
      onClose={onClose}
    >
      <NewBooking initialDate={initialDate} onShowDay={onShowDay} />
    </Modal>
  )
}

/** Lives only while the dialog is open: every time it opens, it starts clean. */
function NewBooking({
  initialDate,
  onShowDay,
}: Pick<NewBookingDialogProps, 'initialDate' | 'onShowDay'>) {
  const offerings = useBookableOfferings(OFFERING_CODES.DOOR_TO_DOOR)
  const createBooking = useCreateManualBooking()
  const [chosenOfferingId, setChosenOfferingId] = useState<number | null>(null)
  const [date, setDate] = useState(initialDate)
  const [created, setCreated] = useState<ManualBooking | null>(null)

  // With a single offering there is nothing to choose.
  const offeringId =
    chosenOfferingId ?? (offerings.data?.length === 1 ? offerings.data[0].id : null)
  const rules = offerings.data?.find(({ id }) => id === offeringId)?.bookingRules
  const fetchDays = useCallback(
    (range: DateRange, signal: AbortSignal) => getOfferingCalendar(offeringId!, range, signal),
    [offeringId],
  )

  if (created) {
    return (
      <NewBookingResult
        created={created}
        onShowDay={() => onShowDay(created.booking.date)}
        onAnother={() => setCreated(null)}
      />
    )
  }
  if (offerings.isPending) return <Spinner label="Cargando servicios…" />
  if (offerings.isError) return <Alert tone="error">{offerings.error.message}</Alert>
  if (offerings.data.length === 0) {
    return <Alert tone="info">No hay servicios puerta a puerta activos.</Alert>
  }

  return (
    <>
      {offerings.data.length > 1 && (
        <OfferingPicker
          offerings={offerings.data}
          selectedId={offeringId}
          onSelect={setChosenOfferingId}
        />
      )}
      {offeringId !== null && date === null && (
        <BookingCalendar
          key={offeringId}
          queryKey={catalogKeys.calendar(offeringId)}
          fetchDays={fetchDays}
          daysAhead={rules?.windowDays}
          selectedDate={null}
          onSelect={setDate}
        />
      )}
      {offeringId !== null && date !== null && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-ink first-letter:uppercase">
              {formatWeekdayDate(date)}
            </h3>
            <Button variant="secondary" size="sm" onClick={() => setDate(null)}>
              Cambiar día
            </Button>
          </div>
          <DayBooking
            key={`${offeringId}-${date}`}
            offeringId={offeringId}
            date={date}
            seatsPerBooking={rules?.maxSeats}
            bookedBy="COMPANY"
            createBooking={createBooking}
            onBooked={setCreated}
          />
        </>
      )}
    </>
  )
}
