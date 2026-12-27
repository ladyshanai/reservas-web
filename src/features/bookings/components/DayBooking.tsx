import { useState } from 'react'
import type { CreatedBooking } from '../../../shared/booking/types'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Spinner } from '../../../shared/ui'
import {
  rateOn,
  SlotPicker,
  SlotSummary,
  useOfferingRates,
  useSlots,
  type OfferingRate,
  type Slot,
} from '../../catalog'
import { DoorToDoorBookingForm, type DoorToDoorBookingFormProps } from './DoorToDoorBookingForm'

function describeSlot(slot: Slot, rates: readonly OfferingRate[]): string {
  const seats = slot.freeSeats === 1 ? '1 lugar libre' : `${slot.freeSeats} lugares libres`
  const rate = rateOn(rates, slot.date, slot)
  const price = rate ? `${formatMoney(rate.amount, rate.currency)} por lugar` : 'Sin precio cargado'
  return `${seats} · ${price}`
}

export interface DayBookingProps<T extends CreatedBooking> extends Pick<
  DoorToDoorBookingFormProps<T>,
  'seatsPerBooking' | 'bookedBy' | 'createBooking' | 'onBooked'
> {
  readonly offeringId: number
  readonly date: string
}

/** Inside a modal: the departures of the chosen day and, once one is picked, the form. */
export function DayBooking<T extends CreatedBooking>({
  offeringId,
  date,
  ...form
}: DayBookingProps<T>) {
  const slots = useSlots(offeringId, date, date)
  const rates = useOfferingRates(offeringId)
  const [chosenSlotId, setChosenSlotId] = useState<number | null>(null)

  // With a single departure there is nothing to choose. Taken from the fresh list:
  // if the departure filled up meanwhile, the form disappears.
  const slotId = chosenSlotId ?? (slots.data?.length === 1 ? slots.data[0].id : null)
  const currentSlot = slots.data?.find((slot) => slot.id === slotId) ?? null

  if (slots.isPending || rates.isPending) {
    return <Spinner label="Cargando salidas…" />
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
        <SlotSummary slot={slots.data[0]} details={describeSlot(slots.data[0], rates.data)} />
      )}
      {currentSlot && (
        <DoorToDoorBookingForm
          key={currentSlot.id}
          slot={currentSlot}
          rate={rateOn(rates.data, currentSlot.date, currentSlot)}
          {...form}
        />
      )}
    </div>
  )
}
