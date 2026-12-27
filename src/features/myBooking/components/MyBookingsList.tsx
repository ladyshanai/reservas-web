import { CalendarClock, CalendarX2, History } from 'lucide-react'
import { ButtonLink, Card, EmptyState, FilterTabs } from '../../../shared/ui'
import type { MyBooking } from '../types'
import { MyBookingCard } from './MyBookingCard'

export type BookingsTab = 'UPCOMING' | 'HISTORY'

export interface MyBookingsListProps {
  readonly bookings: readonly MyBooking[]
  readonly tab: BookingsTab
  readonly onTabChange: (tab: BookingsTab) => void
}

/** Bookings this browser may manage, which open without typing anything. The backend says which are still ahead. */
export function MyBookingsList({ bookings, tab, onTabChange }: MyBookingsListProps) {
  if (bookings.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={CalendarX2}
          title="No hay reservas en este dispositivo"
          description="Las que hagas desde acá van a aparecer en esta página."
          action={<ButtonLink to="/">Hacer una reserva</ButtonLink>}
        />
      </Card>
    )
  }
  // They arrive with the latest trips first: ahead, the next one matters most.
  const upcoming = bookings.filter((booking) => booking.upcoming).toReversed()
  const history = bookings.filter((booking) => !booking.upcoming)
  const shown = tab === 'UPCOMING' ? upcoming : history
  return (
    <section aria-label="Tus reservas en este dispositivo" className="flex flex-col gap-4">
      <FilterTabs
        label="Qué reservas ver"
        value={tab}
        onChange={onTabChange}
        tabs={[
          { value: 'UPCOMING', label: 'Próximas', count: upcoming.length },
          { value: 'HISTORY', label: 'Historial', count: history.length },
        ]}
      />
      <h2 className="sr-only">{tab === 'UPCOMING' ? 'Próximas' : 'Historial'}</h2>
      {shown.length > 0 ? (
        <ul className="grid gap-4">
          {shown.map((booking) => (
            <li key={booking.code}>
              <MyBookingCard booking={booking} />
            </li>
          ))}
        </ul>
      ) : (
        <Card>
          {tab === 'UPCOMING' ? (
            <EmptyState
              icon={CalendarClock}
              title="No tenés reservas próximas"
              description="Las anteriores están en Historial."
              action={<ButtonLink to="/">Hacer una reserva</ButtonLink>}
            />
          ) : (
            <EmptyState
              icon={History}
              title="Todavía no hay historial"
              description="Acá van a quedar las reservas que ya pasaron o se cancelaron."
            />
          )}
        </Card>
      )}
    </section>
  )
}
