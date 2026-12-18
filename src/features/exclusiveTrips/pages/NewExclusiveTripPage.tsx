import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card } from '../../../shared/ui'
import { OFFERING_CODES, rateOn, useOfferingRates, useOfferingsWithCode } from '../../catalog'
import { DayPicker } from '../components/DayPicker'
import { ExclusiveTripForm } from '../components/ExclusiveTripForm'
import { useAvailableDays } from '../hooks/useExclusiveTrips'
import type { AvailableDay } from '../types'

export function NewExclusiveTripPage() {
  const navigate = useNavigate()
  const days = useAvailableDays()
  const offerings = useOfferingsWithCode(OFFERING_CODES.EXCLUSIVE)
  const rates = useOfferingRates(offerings.data?.[0]?.id ?? null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  // Taken from the fresh list: if the day was taken meanwhile, the form disappears.
  const selectedDay: AvailableDay | null =
    days.data?.find((day) => day.date === selectedDate) ?? null
  const error = days.error ?? offerings.error ?? rates.error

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
        {days.isPending && <p className="text-slate-600">Cargando días disponibles…</p>}
        {error && <Alert tone="error">{error.message}</Alert>}
        {days.data && (
          <DayPicker
            days={days.data}
            selectedDate={selectedDay?.date ?? null}
            onSelect={(day) => setSelectedDate(day.date)}
          />
        )}
      </Card>

      {selectedDay && rates.data && (
        <Card>
          <ExclusiveTripForm
            key={selectedDay.date}
            day={selectedDay}
            price={rateOn(rates.data, selectedDay.date)}
            onBooked={(created) =>
              navigate(BOOKING_CONFIRMED_PATH, {
                state: confirmationState(
                  created,
                  'Te guardamos el día. Pagá para confirmar el viaje.',
                ),
              })
            }
          />
        </Card>
      )}
    </div>
  )
}
