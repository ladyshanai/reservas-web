import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { noticeState } from '../../../shared/routing/notice'
import { MY_BOOKINGS_PATH } from '../../../shared/routing/paths'
import { Alert, Card } from '../../../shared/ui'
import { DayPicker } from '../components/DayPicker'
import { ExclusiveTripForm } from '../components/ExclusiveTripForm'
import { useAvailableDays } from '../hooks/useExclusiveTrips'
import type { AvailableDay } from '../types'

export function NewExclusiveTripPage() {
  const navigate = useNavigate()
  const days = useAvailableDays()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  // Taken from the fresh list: if the day was taken meanwhile, the form disappears.
  const selectedDay: AvailableDay | null =
    days.data?.find((day) => day.date === selectedDate) ?? null

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-brand underline">
        Volver
      </Link>
      <h1 className="text-xl font-bold">Pedir un viaje exclusivo</h1>
      <p className="text-slate-600">
        El auto va solo para vos y tu grupo, en el horario que elijas. La empresa te pasa el precio.
      </p>

      <Card>
        <h2 className="mb-2 font-semibold">¿Qué día?</h2>
        {days.isPending && <p className="text-slate-600">Cargando días disponibles…</p>}
        {days.isError && <Alert tone="error">{days.error.message}</Alert>}
        {days.data && (
          <DayPicker
            days={days.data}
            selectedDate={selectedDay?.date ?? null}
            onSelect={(day) => setSelectedDate(day.date)}
          />
        )}
      </Card>

      {selectedDay && (
        <Card>
          <ExclusiveTripForm
            key={selectedDay.date}
            day={selectedDay}
            onRequested={() =>
              navigate(MY_BOOKINGS_PATH, {
                state: noticeState('Pedido enviado. Te avisamos el precio en Mis reservas.'),
              })
            }
          />
        </Card>
      )}
    </div>
  )
}
