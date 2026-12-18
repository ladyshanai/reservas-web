import type { BookingAccess, BookingSummary, CreatedBooking } from './types'

/**
 * Navigation state of the confirmation screen. It lives only in the browser history:
 * the code and phone are never written to storage.
 */
export interface ConfirmationState {
  readonly booking: BookingSummary
  readonly kind: CreatedBooking['kind']
  readonly nextStep: string
}

export function confirmationState(created: CreatedBooking, nextStep: string): ConfirmationState {
  return { booking: created.booking, kind: created.kind, nextStep }
}

export function readConfirmation(state: unknown): ConfirmationState | null {
  if (typeof state !== 'object' || state === null || !('booking' in state)) {
    return null
  }
  const candidate = state as Partial<ConfirmationState>
  return typeof candidate.booking?.code === 'string' && typeof candidate.nextStep === 'string'
    ? (candidate as ConfirmationState)
    : null
}

/** State that makes the "Mi reserva" page open a booking right away. */
export interface AccessState {
  readonly access: BookingAccess
}

export function accessState(access: BookingAccess): AccessState {
  return { access }
}

export function readAccess(state: unknown): BookingAccess | null {
  if (typeof state !== 'object' || state === null || !('access' in state)) {
    return null
  }
  const access = (state as { access: unknown }).access as Partial<BookingAccess> | null
  return typeof access?.code === 'string' && typeof access.phone === 'string'
    ? { code: access.code, phone: access.phone }
    : null
}
