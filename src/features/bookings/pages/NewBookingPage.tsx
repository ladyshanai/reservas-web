import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import type { DateRange } from '../../../shared/booking/calendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { formatDayTitle, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card, Modal } from '../../../shared/ui'
import { DoorToDoorBookingForm } from '../components/DoorToDoorBookingForm'
import {
  catalogKeys,
  getOfferingCalendar,
  OfferingPicker,
  OFFERING_CODES,
  rateOn,
  SlotPicker,
  useOfferingRates,
  useOfferingsWithCode,
  useSlots,
  type OfferingRate,
  type Slot,
} from '../../catalog'

function describeSlot(slot: Slot, rates: readonly OfferingRate[]): string {
  const seats = slot.freeSeats === 1 ? '1 lugar libre' : `${slot.freeSeats} lugares libres`
  const rate = rateOn(rates, slot.date)
  const price = rate ? `${formatMoney(rate.amount, rate.currency)} por lugar` : 'Sin precio cargado'
  return `${seats} · ${price}`
}

export function NewBookingPage() {
  const offerings = useOfferingsWithCode(OFFERING_CODES.DOOR_TO_DOOR)
  const [chosenOfferingId, setChosenOfferingId] = useState<number | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  // With a single offering there is nothing to choose.
  const offeringId =
    chosenOfferingId ?? (offerings.data?.length === 1 ? offerings.data[0].id : null)

  const fetchDays = useCallback(
    (range: DateRange, signal: AbortSignal) => getOfferingCalendar(offeringId!, range, signal),
    [offeringId],
  )

  const chooseOffering = (id: number) => {
    setChosenOfferingId(id)
    setSelectedDate(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Reservar viaje</h1>

      {offerings.isPending && <p className="text-slate-600">Cargando servicios…</p>}
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data?.length === 0 && (
        <Alert tone="info">No hay servicios disponibles para reservar.</Alert>
      )}

      {offerings.data && offerings.data.length > 1 && (
        <Card>
          <h2 className="mb-2 font-semibold">Servicio</h2>
          <OfferingPicker
            offerings={offerings.data}
            selectedId={offeringId}
            onSelect={chooseOffering}
          />
        </Card>
      )}

      {offeringId !== null && (
        <Card>
          <h2 className="mb-2 font-semibold">¿Qué día viajás?</h2>
          <BookingCalendar
            key={offeringId}
            queryKey={catalogKeys.calendar(offeringId)}
            fetchDays={fetchDays}
            selectedDate={selectedDate}
            onSelect={setSelectedDate}
          />
        </Card>
      )}

      {offeringId !== null && selectedDate && (
        <Modal isOpen title={formatDayTitle(selectedDate)} onClose={() => setSelectedDate(null)}>
          <DayBooking offeringId={offeringId} date={selectedDate} />
        </Modal>
      )}
    </div>
  )
}

interface DayBookingProps {
  readonly offeringId: number
  readonly date: string
}

/** Inside the modal: the departures of the chosen day and, once one is picked, the form. */
function DayBooking({ offeringId, date }: DayBookingProps) {
  const navigate = useNavigate()
  const slots = useSlots(offeringId, date, date)
  const rates = useOfferingRates(offeringId)
  const [chosenSlotId, setChosenSlotId] = useState<number | null>(null)

  // With a single departure there is nothing to choose. Taken from the fresh list:
  // if the departure filled up meanwhile, the form disappears.
  const slotId = chosenSlotId ?? (slots.data?.length === 1 ? slots.data[0].id : null)
  const currentSlot = slots.data?.find((slot) => slot.id === slotId) ?? null

  if (slots.isPending || rates.isPending) {
    return <p className="text-slate-600">Cargando salidas…</p>
  }
  if (slots.isError) return <Alert tone="error">{slots.error.message}</Alert>
  if (rates.isError) return <Alert tone="error">{rates.error.message}</Alert>
  if (slots.data.length === 0) {
    return <Alert tone="info">Ese día ya no tiene salidas con lugar. Elegí otro día.</Alert>
  }

  return (
    <div className="flex flex-col gap-4">
      {slots.data.length > 1 && (
        <SlotPicker
          slots={slots.data}
          selectedSlotId={currentSlot?.id ?? null}
          onSelect={(slot) => setChosenSlotId(slot.id)}
          renderDetails={(slot) => describeSlot(slot, rates.data)}
        />
      )}
      {slots.data.length === 1 && (
        <p className="flex flex-col text-slate-700">
          <span className="font-semibold">
            {formatTime(slots.data[0].departureTime)} · {slots.data[0].route}
          </span>
          <span className="text-sm">{describeSlot(slots.data[0], rates.data)}</span>
        </p>
      )}
      {currentSlot && (
        <DoorToDoorBookingForm
          key={currentSlot.id}
          slot={currentSlot}
          rate={rateOn(rates.data, currentSlot.date)}
          onBooked={(created, codeSentBy) =>
            navigate(BOOKING_CONFIRMED_PATH, {
              state: confirmationState(
                created,
                'Te guardamos el lugar. Pagá para confirmar la reserva.',
                codeSentBy,
              ),
            })
          }
        />
      )}
    </div>
  )
}
