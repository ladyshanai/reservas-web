import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card } from '../../../shared/ui'
import { SlotPicker, useUpcomingRange } from '../../catalog'
import { ParcelForm } from '../components/ParcelForm'
import { useParcelSlots } from '../hooks/useParcels'

/** Parcels travel on the regular departures; how far ahead they can be requested. */
const DAYS_AHEAD = 14

export function NewParcelPage() {
  const navigate = useNavigate()
  const [selectedSlotId, setSelectedSlotId] = useState<number | null>(null)
  const range = useUpcomingRange(DAYS_AHEAD)
  const slots = useParcelSlots(range.from, range.to)
  // Taken from the fresh list: if the company closed the departure meanwhile, the form disappears.
  const currentSlot = slots.data?.find((slot) => slot.id === selectedSlotId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Enviar o retirar un paquete</h1>

      <Card>
        <h2 className="mb-2 font-semibold">¿En qué salida viaja?</h2>
        {slots.isPending && <p className="text-slate-600">Cargando salidas…</p>}
        {slots.isError && <Alert tone="error">{slots.error.message}</Alert>}
        {slots.data && (
          <SlotPicker
            slots={slots.data}
            selectedSlotId={currentSlot?.id ?? null}
            onSelect={(slot) => setSelectedSlotId(slot.id)}
          />
        )}
      </Card>

      {currentSlot && (
        <Card>
          <ParcelForm
            key={currentSlot.id}
            slot={currentSlot}
            onRequested={(created) =>
              navigate(BOOKING_CONFIRMED_PATH, {
                state: confirmationState(
                  created,
                  'La empresa te va a pasar el precio. Mientras tanto podés agregar fotos del paquete desde Mi reserva.',
                ),
              })
            }
          />
        </Card>
      )}
    </div>
  )
}
