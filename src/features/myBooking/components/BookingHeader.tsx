import { CUSTOMER_STATUS_LABELS } from '../customerStatus'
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
    <div className="flex flex-col gap-2 border-b border-line pb-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <StatusBadge status={booking.status} labels={CUSTOMER_STATUS_LABELS} />
      </div>
      <p className="text-sm text-ink-muted">
        Código de reserva:{' '}
        <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono font-semibold tracking-wider text-ink">
          {formatBookingCode(booking.code)}
        </span>
      </p>
    </div>
  )
}
