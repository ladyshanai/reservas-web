import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { QUOTED_BOOKING_STEPS, formStep } from '../../../shared/booking/bookingSteps'
import { formatDayTitle } from '../../../shared/format/dates'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import {
  Alert,
  BackLink,
  Card,
  CardHeader,
  Modal,
  PageContainer,
  PageHeader,
  Spinner,
  Stepper,
} from '../../../shared/ui'
import { OFFERING_CODES, SlotPicker, SlotSummary } from '../../catalog'
import { usePublicOffering } from '../../company'
import { getParcelCalendar } from '../api/parcelsApi'
import { ParcelForm } from '../components/ParcelForm'
import { parcelKeys, useParcelSlots } from '../hooks/useParcels'

export function NewParcelPage() {
  const service = usePublicOffering(OFFERING_CODES.PARCEL)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  return (
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver a servicios</BackLink>}
        title="Enviar o retirar un paquete"
        description="Elegí el día y contanos qué llevás. La empresa te pasa el precio antes de confirmar."
      />
      <Stepper steps={QUOTED_BOOKING_STEPS} current={formStep(selectedDate)} />

      <Card padding="lg">
        <CardHeader
          title="¿Qué día viaja el paquete?"
          description="Tocá un día disponible para completar el pedido."
        />
        <BookingCalendar
          queryKey={parcelKeys.calendar}
          fetchDays={getParcelCalendar}
          daysAhead={service?.windowDays}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />
      </Card>

      {selectedDate && (
        <Modal
          isOpen
          title={formatDayTitle(selectedDate)}
          description="Contanos qué llevás y quién lo entrega y recibe."
          onClose={() => setSelectedDate(null)}
        >
          <DayParcel date={selectedDate} />
        </Modal>
      )}
    </PageContainer>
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

  if (slots.isPending) return <Spinner label="Cargando salidas…" />
  if (slots.isError) return <Alert tone="error">{slots.error.message}</Alert>
  if (slots.data.length === 0) {
    return <Alert tone="info">Ese día ya no se reciben paquetes. Elegí otro día.</Alert>
  }

  return (
    <div className="flex flex-col gap-6">
      {slots.data.length > 1 ? (
        <SlotPicker
          slots={slots.data}
          selectedSlotId={currentSlot?.id ?? null}
          onSelect={(slot) => setChosenSlotId(slot.id)}
        />
      ) : (
        <SlotSummary slot={slots.data[0]} />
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
