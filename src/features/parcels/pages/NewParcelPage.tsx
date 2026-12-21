import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { formatDayTitle, formatTime } from '../../../shared/format/dates'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card, Modal } from '../../../shared/ui'
import { SlotPicker } from '../../catalog'
import { getParcelCalendar } from '../api/parcelsApi'
import { ParcelForm } from '../components/ParcelForm'
import { parcelKeys, useParcelSlots } from '../hooks/useParcels'

export function NewParcelPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Enviar o retirar un paquete</h1>

      <Card>
        <h2 className="mb-2 font-semibold">¿Qué día viaja el paquete?</h2>
        <BookingCalendar
          queryKey={parcelKeys.calendar}
          fetchDays={getParcelCalendar}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />
      </Card>

      {selectedDate && (
        <Modal isOpen title={formatDayTitle(selectedDate)} onClose={() => setSelectedDate(null)}>
          <DayParcel date={selectedDate} />
        </Modal>
      )}
    </div>
  )
}

/** Inside the modal: the departures of the chosen day that take parcels and, once one is picked, the form. */
function DayParcel({ date }: { readonly date: string }) {
  const navigate = useNavigate()
  const slots = useParcelSlots(date, date)
  const [chosenSlotId, setChosenSlotId] = useState<number | null>(null)

  // With a single departure there is nothing to choose. Taken from the fresh list:
  // if the company closed the departure meanwhile, the form disappears.
  const slotId = chosenSlotId ?? (slots.data?.length === 1 ? slots.data[0].id : null)
  const currentSlot = slots.data?.find((slot) => slot.id === slotId) ?? null

  if (slots.isPending) return <p className="text-slate-600">Cargando salidas…</p>
  if (slots.isError) return <Alert tone="error">{slots.error.message}</Alert>
  if (slots.data.length === 0) {
    return <Alert tone="info">Ese día ya no se reciben paquetes. Elegí otro día.</Alert>
  }

  return (
    <div className="flex flex-col gap-4">
      {slots.data.length > 1 ? (
        <SlotPicker
          slots={slots.data}
          selectedSlotId={currentSlot?.id ?? null}
          onSelect={(slot) => setChosenSlotId(slot.id)}
        />
      ) : (
        <p className="font-semibold text-slate-700">
          {formatTime(slots.data[0].departureTime)} · {slots.data[0].route}
        </p>
      )}
      {currentSlot && (
        <ParcelForm
          key={currentSlot.id}
          slot={currentSlot}
          onRequested={(created, codeSentBy) =>
            navigate(BOOKING_CONFIRMED_PATH, {
              state: confirmationState(
                created,
                'La empresa te va a pasar el precio. Mientras tanto podés agregar fotos del paquete desde Mi reserva.',
                codeSentBy,
              ),
            })
          }
        />
      )}
    </div>
  )
}
