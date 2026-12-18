/** Lifecycle of every booking (trip, parcel, exclusive trip), as defined by the backend. */
export type BookingStatus =
  | 'REQUESTED'
  | 'QUOTED'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'PICKED_UP'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'COMPLETED'

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  REQUESTED: 'Pedida',
  QUOTED: 'Cotizada',
  PENDING_PAYMENT: 'Pago pendiente',
  CONFIRMED: 'Confirmada',
  PICKED_UP: 'En viaje',
  REJECTED: 'Rechazada',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Vencida',
  COMPLETED: 'Completada',
}

/** Statuses in which the customer may still cancel (a picked-up parcel is already travelling). */
const CANCELLABLE: ReadonlySet<BookingStatus> = new Set([
  'REQUESTED',
  'QUOTED',
  'PENDING_PAYMENT',
  'CONFIRMED',
])

export function isCancellable(status: BookingStatus): boolean {
  return CANCELLABLE.has(status)
}

/** What a customer can do with a quoted request (parcel or exclusive trip): accept, reject or cancel. */
export type CustomerDecision = 'CONFIRMED' | 'REJECTED' | 'CANCELLED'
