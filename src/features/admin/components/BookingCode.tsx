import { formatBookingCode } from '../../../shared/format/bookingCode'

/** The code the customer got when booking: Carlos finds the booking with it on the phone. */
export function BookingCode({ code }: { readonly code: string }) {
  return (
    <p className="text-sm text-ink-muted">
      Código{' '}
      <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono font-semibold text-ink">
        {formatBookingCode(code)}
      </span>
    </p>
  )
}
