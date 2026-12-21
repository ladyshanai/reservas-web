import { CalendarClock, Inbox } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { formatLongDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  MonthCalendar,
  PageHeader,
  Spinner,
} from '../../../shared/ui'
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Puerta a puerta"
        description="Elegí un día para ver quién viaja y dónde buscarlo."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          <Card>
            <MonthCalendar value={date} today={today} onChange={(day) => update(day, status)} />
          </Card>
        </div>

        <section aria-labelledby="door-to-door-day" className="flex min-w-0 flex-col gap-4">
          <h2
            id="door-to-door-day"
            className="text-lg font-semibold tracking-tight text-ink first-letter:uppercase"
          >
            {formatLongDate(date)}
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <StatusFilter
              statuses={STATUSES}
              value={status}
              onChange={(nextStatus) => update(date, nextStatus)}
            />
            <Button
              variant="secondary"
              icon={CalendarClock}
              className="whitespace-nowrap"
              onClick={() => setDeparturesOpen(true)}
            >
              Salidas del día
            </Button>
          </div>

          {bookings.isPending && <Spinner label="Cargando reservas…" />}
          {bookings.isError && <Alert tone="error">{bookings.error.message}</Alert>}
          {bookings.data?.length === 0 && (
            <Card>
              <EmptyState
                icon={Inbox}
                title="No hay reservas con este estado este día."
                description="Elegí otro día en el calendario o cambiá el estado."
              />
            </Card>
          )}
          {bookings.data?.map((booking) => (
            <DoorToDoorBookingCard key={booking.bookingId} booking={booking} />
          ))}
        </section>
      </div>

      <DayDeparturesDialog
        date={date}
        isOpen={isDeparturesOpen}
        onClose={() => setDeparturesOpen(false)}
      />
    </div>
  )
}
