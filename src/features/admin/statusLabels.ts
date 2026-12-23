import type { BookingStatus } from '../../shared/booking/bookingStatus'

type Labels = Readonly<Record<BookingStatus, string>>

/** How a section of the panel names each status (the customers' pages have their own words). */
export interface StatusLabels {
  /** On one booking: "Solicitado". */
  readonly one: Labels
  /** On its tab: "Solicitados". */
  readonly many: Labels
}

const ONE: Labels = {
  REQUESTED: 'Solicitado',
  QUOTED: 'Cotizado',
  PENDING_PAYMENT: 'Pago pendiente',
  CONFIRMED: 'Confirmado',
  PICKED_UP: 'En viaje',
  REJECTED: 'Rechazado',
  CANCELLED: 'Cancelado',
  EXPIRED: 'Vencido',
  COMPLETED: 'Completado',
}

const MANY: Labels = {
  REQUESTED: 'Solicitados',
  QUOTED: 'Cotizados',
  PENDING_PAYMENT: 'Pago pendiente',
  CONFIRMED: 'Confirmados',
  PICKED_UP: 'En viaje',
  REJECTED: 'Rechazados',
  CANCELLED: 'Cancelados',
  EXPIRED: 'Vencidos',
  COMPLETED: 'Completados',
}

export const TRIP_STATUS_LABELS: StatusLabels = { one: ONE, many: MANY }

export const PARCEL_STATUS_LABELS: StatusLabels = {
  one: { ...ONE, COMPLETED: 'Entregado' },
  many: { ...MANY, COMPLETED: 'Entregados' },
}

/** Door-to-door bookings ("reservas"). */
export const BOOKING_TAB_LABELS: Labels = {
  REQUESTED: 'Solicitadas',
  QUOTED: 'Cotizadas',
  PENDING_PAYMENT: 'Pago pendiente',
  CONFIRMED: 'Confirmadas',
  PICKED_UP: 'En viaje',
  REJECTED: 'Rechazadas',
  CANCELLED: 'Canceladas',
  EXPIRED: 'Vencidas',
  COMPLETED: 'Completadas',
}
