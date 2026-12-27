import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import type { PublicBooking } from '../../../shared/booking/types'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { formatWeekdayDate } from '../../../shared/format/dates'
import { Card, CardHeader } from '../../../shared/ui'

/** Bookings this browser may manage: they open without typing anything. */
export function MyBookingsList({ bookings }: { readonly bookings: readonly PublicBooking[] }) {
  return (
    <Card padding="lg">
      <CardHeader title="Tus reservas en este dispositivo" />
      <ul className="flex flex-col divide-y divide-line">
        {bookings.map((booking) => (
          <li key={booking.code}>
            <Link
              to={myBookingPath(booking.code)}
              className="focus-ring -mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-surface-muted"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium text-ink">{booking.offeringName}</span>
                <span className="text-sm text-ink">
                  {formatWeekdayDate(booking.date)} ·{' '}
                  <span className="font-mono">{formatBookingCode(booking.code)}</span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <StatusBadge status={booking.status} />
                <ChevronRight aria-hidden className="size-4 text-ink-muted" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
