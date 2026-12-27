import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { isPaidDirectly } from '../../../shared/booking/paymentMethods'
import { PAID_BOOKING_STEPS, formStep } from '../../../shared/booking/bookingSteps'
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
import { OFFERING_CODES, useOfferingRates, useOfferingsWithCode } from '../../catalog'
import { usePublicOffering } from '../../company'
import { getExclusiveTripCalendar } from '../api/exclusiveTripsApi'
import { ExclusiveTripForm } from '../components/ExclusiveTripForm'
import { exclusiveTripKeys, useAvailableDays, useTripRoutes } from '../hooks/useExclusiveTrips'

export function NewExclusiveTripPage() {
  const service = usePublicOffering(OFFERING_CODES.EXCLUSIVE)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  return (
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver a servicios</BackLink>}
        title="Reservar un viaje exclusivo"
        description="El auto va solo para vos y tu grupo, en el horario que elijas. El precio es por viaje."
      />
      <Stepper steps={PAID_BOOKING_STEPS} current={formStep(selectedDate)} />

      <Card padding="lg">
        <CardHeader
          title="¿Qué día?"
          description="Tocá un día disponible para completar el viaje."
        />
        <BookingCalendar
          queryKey={exclusiveTripKeys.calendar}
          fetchDays={getExclusiveTripCalendar}
          daysAhead={service?.windowDays}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />
      </Card>

      {selectedDate && (
        <Modal
          isOpen
          title={formatDayTitle(selectedDate)}
          description="Completá los datos del viaje."
          onClose={() => setSelectedDate(null)}
        >
          <DayTrip date={selectedDate} />
        </Modal>
      )}
    </PageContainer>
  )
}

/** Inside the modal: the trip form for the chosen day, with its passenger limit, routes and prices. */
function DayTrip({ date }: { readonly date: string }) {
  const navigate = useNavigate()
  const days = useAvailableDays()
  const offerings = useOfferingsWithCode(OFFERING_CODES.EXCLUSIVE)
  const rates = useOfferingRates(offerings.data?.[0]?.id ?? null)
  const routes = useTripRoutes()
  const error = days.error ?? offerings.error ?? rates.error ?? routes.error
  // Taken from the fresh list: if the day was taken meanwhile, the form disappears.
  const day = days.data?.find((availableDay) => availableDay.date === date)

  if (error) return <Alert tone="error">{error.message}</Alert>
  if (!days.data || !rates.data || !routes.data) return <Spinner />
  if (!day) return <Alert tone="info">Ese día ya no está disponible. Elegí otro día.</Alert>

  return (
    <ExclusiveTripForm
      key={day.date}
      day={day}
      routes={routes.data}
      rates={rates.data}
      onBooked={(created, codeSentBy) =>
        navigate(BOOKING_CONFIRMED_PATH, {
          state: confirmationState(
            created,
            isPaidDirectly(created.paymentOptions)
              ? 'Te guardamos el día mientras le pagás a la empresa.'
              : 'Te guardamos el día. Pagá para confirmar el viaje.',
            codeSentBy,
          ),
        })
      }
    />
  )
}
