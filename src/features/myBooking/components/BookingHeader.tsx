import { StatusBadge } from '../../../shared/booking/StatusBadge'
import type { BookingSummary } from '../../../shared/booking/types'
import { formatBookingCode } from '../../../shared/format/bookingCode'

export interface BookingHeaderProps {
  readonly title: string
  readonly booking: BookingSummary
}

/** Title, status and code: the same on every kind of booking. */
export function BookingHeader({ title, booking }: BookingHeaderProps) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        <StatusBadge status={booking.status} />
      </div>
      <p className="text-sm text-slate-600">
        Código de reserva:{' '}
        <span className="font-mono font-semibold tracking-wider text-slate-900">
          {formatBookingCode(booking.code)}
        </span>
      </p>
    </>
  )
}
