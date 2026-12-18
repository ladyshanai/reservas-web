import { formatBookingCode } from '../../../shared/format/bookingCode'

/** The code the customer got when booking: Carlos finds the booking with it on the phone. */
export function BookingCode({ code }: { readonly code: string }) {
  return (
    <p className="text-sm text-slate-600">
      Código{' '}
      <span className="font-mono font-semibold text-slate-900">{formatBookingCode(code)}</span>
    </p>
  )
}
