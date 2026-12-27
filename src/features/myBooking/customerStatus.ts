import type { BookingStatus } from '../../shared/booking/bookingStatus'

/** Status of a booking in the words of its customer: what is missing, and from whom. */
export const CUSTOMER_STATUS_LABELS: Readonly<Record<BookingStatus, string>> = {
  REQUESTED: 'Esperando precio',
  QUOTED: 'Tenés un precio',
  PENDING_PAYMENT: 'Falta pagar',
  CONFIRMED: 'Confirmada',
  PICKED_UP: 'En viaje',
  REJECTED: 'Rechazada',
  CANCELLED: 'Cancelada',
  EXPIRED: 'Vencida',
  COMPLETED: 'Completada',
}
