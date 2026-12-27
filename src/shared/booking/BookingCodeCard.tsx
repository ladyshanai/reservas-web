import { formatBookingCode } from '../format/bookingCode'
import { CopyButton } from '../ui'

export interface BookingCodeCardProps {
  readonly code: string
  readonly title?: string
  /** What the code is, for screen readers and for the name of the copy button. */
  readonly label?: string
}

/** A booking code (or an access code), big, with a button to copy it. */
export function BookingCodeCard({
  code,
  title = 'Tu código de reserva',
  label = 'Código de reserva',
}: BookingCodeCardProps) {
  const written = formatBookingCode(code)
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-brand-soft px-4 py-3">
      <div className="flex flex-col">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p
          className="font-mono text-2xl font-bold tracking-widest whitespace-nowrap text-ink sm:text-3xl"
          aria-label={label}
        >
          {written}
        </p>
      </div>
      <CopyButton text={written} what={label.toLowerCase()} isLabelled />
    </div>
  )
}
