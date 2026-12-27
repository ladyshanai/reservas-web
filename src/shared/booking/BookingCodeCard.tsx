import { formatBookingCode } from '../format/bookingCode'

export interface BookingCodeCardProps {
  readonly code: string
  readonly title?: string
  /** What the code is, for screen readers. */
  readonly label?: string
}

/** A booking code (or an access code), big and easy to copy by hand. */
export function BookingCodeCard({
  code,
  title = 'Tu código de reserva',
  label = 'Código de reserva',
}: BookingCodeCardProps) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-dashed border-brand-muted bg-brand-soft px-4 py-5 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      <p
        className="font-mono text-3xl font-bold tracking-[0.2em] text-ink sm:text-4xl"
        aria-label={label}
      >
        {formatBookingCode(code)}
      </p>
    </div>
  )
}
