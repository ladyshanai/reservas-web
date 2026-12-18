import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { formatMoney } from '../../../shared/format/money'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card } from '../../../shared/ui'
import { DoorToDoorBookingForm } from '../components/DoorToDoorBookingForm'
import {
  OfferingPicker,
  rateOn,
  SlotPicker,
  OFFERING_CODES,
  useOfferingsWithCode,
  useOfferingRates,
  useSlots,
  useUpcomingRange,
  type OfferingRate,
  type Slot,
} from '../../catalog'

/** How far ahead the customer sees departures. */
const DAYS_AHEAD = 14

function describeSlot(slot: Slot, rates: readonly OfferingRate[]): string {
  const seats = slot.freeSeats === 1 ? '1 lugar libre' : `${slot.freeSeats} lugares libres`
  const rate = rateOn(rates, slot.date)
  const price = rate ? `${formatMoney(rate.amount, rate.currency)} por lugar` : 'Sin precio cargado'
  return `${seats} · ${price}`
}

export function NewBookingPage() {
  const navigate = useNavigate()
  const offerings = useOfferingsWithCode(OFFERING_CODES.DOOR_TO_DOOR)
  const [chosenOfferingId, setChosenOfferingId] = useState<number | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)

  // With a single offering there is nothing to choose.
  const offeringId =
    chosenOfferingId ?? (offerings.data?.length === 1 ? offerings.data[0].id : null)

  const range = useUpcomingRange(DAYS_AHEAD)
  const slots = useSlots(offeringId, range.from, range.to)
  const rates = useOfferingRates(offeringId)

  // The selected departure may disappear after a refresh (sold out by someone else).
  const currentSlot = slots.data?.find((slot) => slot.id === selectedSlot?.id) ?? null

  const chooseOffering = (id: number) => {
    setChosenOfferingId(id)
    setSelectedSlot(null)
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
          <h2 className="mb-2 font-semibold">Elegí la salida</h2>
          {(slots.isPending || rates.isPending) && (
            <p className="text-slate-600">Cargando salidas…</p>
          )}
          {slots.isError && <Alert tone="error">{slots.error.message}</Alert>}
          {rates.isError && <Alert tone="error">{rates.error.message}</Alert>}
          {slots.data && rates.data && (
            <SlotPicker
              slots={slots.data}
              selectedSlotId={currentSlot?.id ?? null}
              onSelect={setSelectedSlot}
              renderDetails={(slot) => describeSlot(slot, rates.data)}
            />
          )}
        </Card>
      )}

      {currentSlot && rates.data && (
        <Card>
          <DoorToDoorBookingForm
            key={currentSlot.id}
            slot={currentSlot}
            rate={rateOn(rates.data, currentSlot.date)}
            onBooked={(created) =>
              navigate(BOOKING_CONFIRMED_PATH, {
                state: confirmationState(
                  created,
                  'Te guardamos el lugar. Pagá para confirmar la reserva.',
                ),
              })
            }
          />
        </Card>
      )}
    </div>
  )
}
