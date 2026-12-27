import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import type { DateRange } from '../../../shared/booking/calendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { isPaidDirectly } from '../../../shared/booking/paymentMethods'
import { formatDayTitle } from '../../../shared/format/dates'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { PAID_BOOKING_STEPS, formStep } from '../../../shared/booking/bookingSteps'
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
import { createDoorToDoorBooking } from '../api/bookingsApi'
import { DayBooking } from '../components/DayBooking'
import {
  catalogKeys,
  getOfferingCalendar,
  OfferingPicker,
  OFFERING_CODES,
  useOfferingsWithCode,
} from '../../catalog'
import { usePublicOffering } from '../../company'

export function NewBookingPage() {
  const navigate = useNavigate()
  const offerings = useOfferingsWithCode(OFFERING_CODES.DOOR_TO_DOOR)
  const service = usePublicOffering(OFFERING_CODES.DOOR_TO_DOOR)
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
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver a servicios</BackLink>}
        title="Reservar viaje"
        description="Elegí el día, la salida y completá tus datos. Te guardamos el lugar hasta que pagues."
      />
      <Stepper steps={PAID_BOOKING_STEPS} current={formStep(selectedDate)} />

      {offerings.isPending && <Spinner label="Cargando servicios…" />}
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data?.length === 0 && (
        <Alert tone="info">No hay servicios disponibles para reservar.</Alert>
      )}

      {offerings.data && offerings.data.length > 1 && (
        <Card>
          <CardHeader title="Servicio" />
          <OfferingPicker
            offerings={offerings.data}
            selectedId={offeringId}
            onSelect={chooseOffering}
          />
        </Card>
      )}

      {offeringId !== null && (
        <Card padding="lg">
          <CardHeader
            title="¿Qué día viajás?"
            description="Tocá un día disponible para ver las salidas."
          />
          <BookingCalendar
            key={offeringId}
            queryKey={catalogKeys.calendar(offeringId)}
            fetchDays={fetchDays}
            daysAhead={service?.windowDays}
            selectedDate={selectedDate}
            onSelect={setSelectedDate}
          />
        </Card>
      )}

      {offeringId !== null && selectedDate && (
        <Modal
          isOpen
          title={formatDayTitle(selectedDate)}
          description="Elegí la salida y completá tus datos."
          onClose={() => setSelectedDate(null)}
        >
          <DayBooking
            offeringId={offeringId}
            date={selectedDate}
            seatsPerBooking={service?.maxSeats}
            bookedBy="CUSTOMER"
            createBooking={createDoorToDoorBooking}
            onBooked={(created, codeSentBy) =>
              navigate(BOOKING_CONFIRMED_PATH, {
                state: confirmationState(
                  created,
                  isPaidDirectly(created.paymentOptions)
                    ? 'Te guardamos el lugar mientras le pagás a la empresa.'
                    : 'Te guardamos el lugar. Pagá para confirmar la reserva.',
                  codeSentBy,
                ),
              })
            }
          />
        </Modal>
      )}
    </PageContainer>
  )
}
