import type { BookingPayment } from './types'

/** What to know about the money before cancelling something already paid. */
export function refundNote(payment: BookingPayment | null, isAdmin: boolean): string {
  if (!payment?.online)
    return 'El dinero no se devuelve solo: arreglá la devolución con el cliente.'
  return isAdmin
    ? 'El dinero no se devuelve solo: una vez cancelada, usá «Devolver el dinero» en la misma reserva.'
    : 'El dinero no se devuelve solo: la devolución la hace quien administra la empresa.'
}
