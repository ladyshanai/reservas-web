import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BookingCalendar } from '../../../shared/booking/BookingCalendar'
import { confirmationState } from '../../../shared/booking/confirmation'
import { formatDayTitle } from '../../../shared/format/dates'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card, Modal } from '../../../shared/ui'
import { OFFERING_CODES, rateOn, useOfferingRates, useOfferingsWithCode } from '../../catalog'
import { getExclusiveTripCalendar } from '../api/exclusiveTripsApi'
import { ExclusiveTripForm } from '../components/ExclusiveTripForm'
import { exclusiveTripKeys, useAvailableDays } from '../hooks/useExclusiveTrips'

export function NewExclusiveTripPage() {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Reservar un viaje exclusivo</h1>
      <p className="text-slate-600">
        El auto va solo para vos y tu grupo, en el horario que elijas. El precio es por viaje.
      </p>

      <Card>
        <h2 className="mb-2 font-semibold">¿Qué día?</h2>
        <BookingCalendar
          queryKey={exclusiveTripKeys.calendar}
          fetchDays={getExclusiveTripCalendar}
          selectedDate={selectedDate}
          onSelect={setSelectedDate}
        />
      </Card>

      {selectedDate && (
        <Modal isOpen title={formatDayTitle(selectedDate)} onClose={() => setSelectedDate(null)}>
          <DayTrip date={selectedDate} />
        </Modal>
      )}
    </div>
  )
}

/** Inside the modal: the trip form for the chosen day, with its passenger limit and price. */
function DayTrip({ date }: { readonly date: string }) {
  const navigate = useNavigate()
  const days = useAvailableDays()
  const offerings = useOfferingsWithCode(OFFERING_CODES.EXCLUSIVE)
  const rates = useOfferingRates(offerings.data?.[0]?.id ?? null)
  const error = days.error ?? offerings.error ?? rates.error
  // Taken from the fresh list: if the day was taken meanwhile, the form disappears.
  const day = days.data?.find((availableDay) => availableDay.date === date)

  if (error) return <Alert tone="error">{error.message}</Alert>
  if (!days.data || !rates.data) return <p className="text-slate-600">Cargando…</p>
  if (!day) return <Alert tone="info">Ese día ya no está disponible. Elegí otro día.</Alert>

  return (
    <ExclusiveTripForm
      key={day.date}
      day={day}
      price={rateOn(rates.data, day.date)}
      onBooked={(created, codeSentBy) =>
        navigate(BOOKING_CONFIRMED_PATH, {
          state: confirmationState(
            created,
            'Te guardamos el día. Pagá para confirmar el viaje.',
            codeSentBy,
          ),
        })
      }
    />
  )
}
