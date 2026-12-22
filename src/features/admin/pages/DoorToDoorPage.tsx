import { CalendarClock, Inbox } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { formatWeekdayDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, Card, EmptyState, PageHeader, Spinner } from '../../../shared/ui'
import { DayDeparturesDialog } from '../components/DayDeparturesDialog'
import { DaySummary } from '../components/DaySummary'
import { DepartureGroup } from '../components/DepartureGroup'
import { DoorToDoorCalendar } from '../components/DoorToDoorCalendar'
import { StatusFilter } from '../components/StatusFilter'
import { groupByDeparture } from '../departures'
import { useAgenda, useDoorToDoorBookings } from '../hooks/useAdmin'
import { parseStatusParam, STATUS_PARAM, toStatusParam } from '../statusParam'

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
/** The day lives in the URL (?fecha=2026-12-14), like the status: reload and back keep them. */
const DATE_PARAM = 'fecha'

export function DoorToDoorPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isDeparturesOpen, setDeparturesOpen] = useState(false)
  const today = useToday()
  const requestedDate = searchParams.get(DATE_PARAM) ?? ''
  const date = ISO_DATE.test(requestedDate) ? requestedDate : today
  const status = parseStatusParam(searchParams.get(STATUS_PARAM), STATUSES, DEFAULT_STATUS)
  const bookings = useDoorToDoorBookings(date, status)
  // Only adds occupancy and departures without bookings: if it fails, the bookings still show.
  const agenda = useAgenda(date)
  const departures = groupByDeparture(bookings.data ?? [], agenda.data?.slots ?? [])
  const isLoading = bookings.isPending || (agenda.isPending && departures.length === 0)

  const update = (nextDate: string, nextStatus: BookingStatus | null) =>
    setSearchParams({ [DATE_PARAM]: nextDate, [STATUS_PARAM]: toStatusParam(nextStatus) })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        isCompact
        title="Puerta a puerta"
        description="Elegí un día para ver quién viaja y dónde buscarlo."
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-18">
          <Card>
            <DoorToDoorCalendar
              value={date}
              today={today}
              onChange={(day) => update(day, status)}
            />
          </Card>
        </div>

        <section aria-labelledby="door-to-door-day" className="flex min-w-0 flex-col gap-4">
          <h2
            id="door-to-door-day"
            className="text-lg font-semibold tracking-tight text-ink first-letter:uppercase"
          >
            {formatWeekdayDate(date)}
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

          {agenda.data && agenda.data.slots.length > 0 && <DaySummary slots={agenda.data.slots} />}

          {isLoading && <Spinner label="Cargando reservas…" />}
          {bookings.isError && <Alert tone="error">{bookings.error.message}</Alert>}
          {agenda.isError && !bookings.isError && (
            <Alert tone="warning">No se pudo cargar la ocupación de las salidas.</Alert>
          )}
          {bookings.data && !isLoading && departures.length === 0 && (
            <Card>
              <EmptyState
                isCompact
                icon={Inbox}
                title={
                  agenda.data
                    ? 'No hay salidas este día.'
                    : 'No hay reservas con este estado este día.'
                }
                description="Elegí otro día en el calendario."
              />
            </Card>
          )}
          {bookings.data &&
            departures.map((departure) => (
              <DepartureGroup key={departure.key} departure={departure} />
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
