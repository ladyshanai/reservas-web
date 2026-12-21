import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { formatLongDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, MonthCalendar } from '../../../shared/ui'
import { DayDeparturesDialog } from '../components/DayDeparturesDialog'
import { DoorToDoorBookingCard } from '../components/DoorToDoorBookingCard'
import { StatusFilter } from '../components/StatusFilter'
import { useDoorToDoorBookings } from '../hooks/useAdmin'

/** Statuses a door-to-door booking goes through. */
const STATUSES: readonly BookingStatus[] = [
  'PENDING_PAYMENT',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
]
/** Confirmed bookings first: they are the ones Carlos picks up that day. */
const DEFAULT_STATUS: BookingStatus = 'CONFIRMED'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** Day and status live in the URL (?fecha=2026-12-14&estado=CONFIRMED): reload and back keep them. */
const DATE_PARAM = 'fecha'
const STATUS_PARAM = 'estado'
const ALL_STATUSES = 'todos'

/** Only known values from the URL are used; anything else falls back to the default. */
function statusFrom(param: string | null): BookingStatus | null {
  if (param === ALL_STATUSES) return null
  return STATUSES.find((status) => status === param) ?? DEFAULT_STATUS
}

export function DoorToDoorPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isDeparturesOpen, setDeparturesOpen] = useState(false)
  const today = useToday()
  const requestedDate = searchParams.get(DATE_PARAM) ?? ''
  const date = ISO_DATE.test(requestedDate) ? requestedDate : today
  const status = statusFrom(searchParams.get(STATUS_PARAM))
  const bookings = useDoorToDoorBookings(date, status)

  const update = (nextDate: string, nextStatus: BookingStatus | null) =>
    setSearchParams({ [DATE_PARAM]: nextDate, [STATUS_PARAM]: nextStatus ?? ALL_STATUSES })

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Puerta a puerta</h1>

      <MonthCalendar value={date} today={today} onChange={(day) => update(day, status)} />
      <StatusFilter
        statuses={STATUSES}
        value={status}
        onChange={(nextStatus) => update(date, nextStatus)}
      />

      <section aria-labelledby="door-to-door-day" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="door-to-door-day" className="text-lg font-bold first-letter:uppercase">
            {formatLongDate(date)}
          </h2>
          <div className="w-full sm:w-auto">
            <Button variant="secondary" onClick={() => setDeparturesOpen(true)}>
              Salidas del día
            </Button>
          </div>
        </div>

        {bookings.isPending && <p className="text-slate-600">Cargando reservas…</p>}
        {bookings.isError && <Alert tone="error">{bookings.error.message}</Alert>}
        {bookings.data?.length === 0 && (
          <p className="text-slate-600">No hay reservas con este estado este día.</p>
        )}
        {bookings.data?.map((booking) => (
          <DoorToDoorBookingCard key={booking.bookingId} booking={booking} />
        ))}
      </section>

      <DayDeparturesDialog
        date={date}
        isOpen={isDeparturesOpen}
        onClose={() => setDeparturesOpen(false)}
      />
    </div>
  )
}
