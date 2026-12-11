import { isCancellable } from '../../../shared/booking/bookingStatus'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Card, ConfirmButton } from '../../../shared/ui'
import { useCancelBooking } from '../hooks/useBookingMutations'
import type { Booking } from '../types'

export function BookingCard({ booking }: { readonly booking: Booking }) {
  const cancel = useCancelBooking()
  const title = `${booking.offeringName}, ${formatLongDate(booking.date)}`

  return (
    <Card>
      <article aria-label={title} className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{booking.offeringName}</h3>
          <StatusBadge status={booking.status} />
        </div>
        <p className="first-letter:uppercase">
          {formatLongDate(booking.date)}
          {booking.departureTime && `, ${formatTime(booking.departureTime)}`}
        </p>
        {booking.route && <p className="text-slate-600">{booking.route}</p>}
        <p className="text-slate-600">
          {booking.seats === 1 ? '1 lugar' : `${booking.seats} lugares`}
          {booking.appliedPrice !== null && ` · ${formatMoney(booking.appliedPrice)}`}
        </p>

        {cancel.isError && <Alert tone="error">{cancel.error.message}</Alert>}
        {isCancellable(booking.status) && (
          <ConfirmButton
            label="Cancelar reserva"
            question="¿Seguro que querés cancelar esta reserva?"
            confirmLabel="Sí, cancelar"
            isLoading={cancel.isPending}
            onConfirm={() => cancel.mutate(booking.id)}
          />
        )}
      </article>
    </Card>
  )
}
