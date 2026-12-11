import { BOOKING_STATUS_LABELS, type BookingStatus } from './bookingStatus'

export function StatusBadge({ status }: { readonly status: BookingStatus }) {
  return (
    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-sm">
      {BOOKING_STATUS_LABELS[status]}
    </span>
  )
}
