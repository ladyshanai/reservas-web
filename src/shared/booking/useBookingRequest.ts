import { useRef } from 'react'
import { ApiError } from '../api'

const RETRY_DELAYS_MS = [1_000, 2_000]

export type SendBooking<TBody, TResult> = (body: TBody, idempotencyKey?: string) => Promise<TResult>

/**
 * Sends a booking so that a lost answer never ends in two bookings: it tries again by itself, and the same
 * data sent again by the customer keeps its identifier, so the backend answers with the booking already made.
 * Other data, or a new booking after a success, is another request.
 */
export function useBookingRequest<TBody, TResult>(send: SendBooking<TBody, TResult>) {
  const unanswered = useRef<{ readonly content: string; readonly id?: string } | null>(null)

  return async (body: TBody): Promise<TResult> => {
    const content = JSON.stringify(body)
    if (unanswered.current?.content !== content) {
      unanswered.current = { content, id: newRequestId() }
    }
    const result = await sendWithRetries(send, body, unanswered.current.id)
    unanswered.current = null
    return result
  }
}

async function sendWithRetries<TBody, TResult>(
  send: SendBooking<TBody, TResult>,
  body: TBody,
  id: string | undefined,
): Promise<TResult> {
  // Without an identifier, sending again could book twice.
  for (const delay of id ? RETRY_DELAYS_MS : []) {
    try {
      return await send(body, id)
    } catch (error) {
      if (!(error instanceof ApiError && error.isOutcomeUnknown)) throw error
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  return send(body, id)
}

/** Browsers only offer it on https and localhost; elsewhere the booking goes without identifier. */
function newRequestId(): string | undefined {
  return 'randomUUID' in crypto ? crypto.randomUUID() : undefined
}
