import { BOOKING_STATUS_LABELS, type BookingStatus } from '../../shared/booking/bookingStatus'
import { myBookingPath } from '../../shared/booking/myBookingLink'
import { formatBookingCode } from '../../shared/format/bookingCode'
import {
  formatClockTime,
  formatShortDate,
  formatTime,
  formatWeekdayDate,
  toIsoDate,
} from '../../shared/format/dates'
import { formatMoney } from '../../shared/format/money'
import type { Receipt, ReceiptBooking, ReceiptIssuer, ReceiptRow } from './types'

/** Only a booking that stands has a receipt. */
const WITH_RECEIPT: ReadonlySet<BookingStatus> = new Set(['CONFIRMED', 'PICKED_UP', 'COMPLETED'])

export function hasReceipt(status: BookingStatus): boolean {
  return WITH_RECEIPT.has(status)
}

/** A confirmed booking is not necessarily paid: only what the backend recorded counts. */
function paymentLabel(payment: ReceiptBooking['payment']): string {
  switch (payment) {
    case 'APPROVED':
      return 'Pagado'
    case 'COMPANY':
      return 'A coordinar con la empresa'
    case 'TO_REFUND':
    case 'REFUNDED':
    case 'DISPUTED':
      return 'Consultá con la empresa'
    case 'PENDING':
    case 'EXPIRED':
    case null:
      return 'Sin pago registrado'
  }
}

/** "Ana Pérez" -> "Ana P.": enough for its owner to recognize it. */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/)
  const surname = words.length > 1 ? words[words.length - 1] : ''
  return surname ? `${words[0]} ${Array.from(surname)[0].toUpperCase()}.` : words[0]
}

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export interface ReceiptContext {
  readonly issuer: ReceiptIssuer
  /** Where this site is published: "https://…". */
  readonly origin: string
  readonly now: Date
}

export function createReceipt(
  booking: ReceiptBooking,
  { issuer, origin, now }: ReceiptContext,
): Receipt {
  const code = formatBookingCode(booking.code)
  const status = BOOKING_STATUS_LABELS[booking.status]
  const statusUrl = `${origin}${myBookingPath(booking.code)}`
  const issuedAt = `${formatShortDate(toIsoDate(now))} a las ${formatClockTime(now.toISOString())}`

  const trip: ReceiptRow[] = [
    { label: 'Servicio', value: booking.service },
    { label: 'Fecha', value: capitalized(formatWeekdayDate(booking.date)) },
  ]
  if (booking.time) trip.push({ label: 'Hora', value: formatTime(booking.time) })
  if (booking.route) trip.push({ label: 'Recorrido', value: booking.route })

  const rows = [{ label: 'Titular', value: shortName(booking.customerName) }, ...trip]
  rows.push(booking.quantity)
  if (booking.price !== null) rows.push({ label: 'Importe', value: formatMoney(booking.price) })
  rows.push({ label: 'Pago', value: paymentLabel(booking.payment) })

  return {
    issuer,
    code,
    status,
    rows,
    statusUrl,
    issuedAt,
    fileName: `Reserva-${issuer.initials || 'comprobante'}-${booking.code}.png`,
    message: [
      `Reserva ${code} en ${issuer.name}`,
      ...trip.map(({ label, value }) => `${label}: ${value}`),
      `Estado al ${issuedAt}: ${status}`,
      `Mirá el estado actual: ${statusUrl}`,
    ].join('\n'),
  }
}

/** The image in words, for who cannot see it. */
export function describeReceipt({ issuer, code, status, rows, issuedAt }: Receipt): string {
  return [
    `Comprobante de la reserva ${code} de ${issuer.name}`,
    `Estado: ${status}`,
    ...rows.map(({ label, value }) => `${label}: ${value}`),
    `Emitido el ${issuedAt}`,
  ].join('. ')
}
