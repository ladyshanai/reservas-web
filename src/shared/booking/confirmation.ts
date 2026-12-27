import type { PaymentOptions } from './paymentMethods'
import type { BookingSummary, ContactChannel, CreatedBooking } from './types'

/**
 * Navigation state of the confirmation screen: what to show until the backend answers how the booking is now.
 * It lives only in the browser history: the customer's data is never written to storage.
 */
export interface ConfirmationState {
  readonly booking: BookingSummary
  readonly kind: CreatedBooking['kind']
  readonly paymentOptions: PaymentOptions | null
  /** Where the code was sent, to tell the customer where to look for it; null if no message was sent. */
  readonly codeSentBy: ContactChannel | null
}

export function confirmationState(
  { booking, kind, paymentOptions }: CreatedBooking,
  codeSentBy: ContactChannel | null,
): ConfirmationState {
  return { booking, kind, paymentOptions: paymentOptions ?? null, codeSentBy }
}

export function readConfirmation(state: unknown): ConfirmationState | null {
  if (typeof state !== 'object' || state === null || !('booking' in state)) {
    return null
  }
  const candidate = state as Partial<ConfirmationState>
  return typeof candidate.booking?.code === 'string' &&
    typeof candidate.kind === 'string' &&
    (candidate.codeSentBy === null ||
      candidate.codeSentBy === 'WHATSAPP' ||
      candidate.codeSentBy === 'SMS')
    ? (candidate as ConfirmationState)
    : null
}
