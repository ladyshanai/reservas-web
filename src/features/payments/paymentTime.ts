import { clockOffsetMs } from '../../shared/api'
import type { BookingSummary } from '../../shared/booking/types'

/** With more time than this, a clock counting seconds is only noise. */
const SOON_MS = 2 * 60 * 60_000

/**
 * OVER is only what the clock says: the backend has not closed the booking yet, and may still find a payment made at
 * the last moment. Only the backend decides.
 */
export type TimeToPay = 'PLENTY' | 'SOON' | 'OVER'

export function timeToPay({
  status,
  paymentDueAt,
}: Pick<BookingSummary, 'status' | 'paymentDueAt'>): TimeToPay {
  if (status !== 'PENDING_PAYMENT' || paymentDueAt === null) return 'PLENTY'
  const left = Date.parse(paymentDueAt) - clockOffsetMs() - Date.now()
  if (left <= 0) return 'OVER'
  return left <= SOON_MS ? 'SOON' : 'PLENTY'
}
