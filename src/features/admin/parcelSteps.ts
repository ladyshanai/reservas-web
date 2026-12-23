import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { AdminParcelStatus } from './types'

export interface ParcelStep {
  readonly status: AdminParcelStatus
  readonly label: string
}

/** The company can still set or correct the price, or reject the request. */
export function isQuotable(status: BookingStatus): boolean {
  return status === 'REQUESTED' || status === 'QUOTED'
}

/** Accepted but not picked up yet, even when its departure already left. */
export function isCancellable(status: BookingStatus): boolean {
  return status === 'CONFIRMED'
}

const NEXT_STEPS: Partial<Record<BookingStatus, ParcelStep>> = {
  CONFIRMED: { status: 'PICKED_UP', label: 'Marcar retirado' },
  PICKED_UP: { status: 'COMPLETED', label: 'Marcar entregado' },
}

/** What is missing when the next step is not the company's; undefined otherwise. */
export function parcelWaitingFor(status: BookingStatus): string | undefined {
  return status === 'QUOTED' ? 'Falta que el cliente acepte el precio.' : undefined
}

/** What the company does next with an accepted parcel; undefined when nothing is left to do. */
export function nextParcelStep(status: BookingStatus): ParcelStep | undefined {
  return NEXT_STEPS[status]
}
