import { useRef } from 'react'
import { ApiError } from '../api'

const RETRY_DELAYS_MS = [1_000, 2_000]

/** What makes a request recognizable if it is sent again. */
export interface RequestIdentity {
  readonly idempotencyKey: string
  /**
   * The identifier only names the request, so the backend also asks for this secret before giving access to the
   * booking it had already made. It lives here, in memory, until the answer arrives.
   */
  readonly retrySecret: string
}

export type SendBooking<TBody, TResult> = (
  body: TBody,
  identity?: RequestIdentity,
) => Promise<TResult>

/**
 * Sends a booking so that a lost answer never ends in two bookings: it tries again by itself, and the same
 * data sent again by the customer keeps its identifier, so the backend answers with the booking already made.
 * Other data, or a new booking after a success, is another request.
 */
export function useBookingRequest<TBody, TResult>(send: SendBooking<TBody, TResult>) {
  const unanswered = useRef<{
    readonly content: string
    readonly identity?: RequestIdentity
  } | null>(null)

  return async (body: TBody): Promise<TResult> => {
    const content = JSON.stringify(body)
    if (unanswered.current?.content !== content) {
      unanswered.current = { content, identity: newIdentity() }
    }
    const result = await sendWithRetries(send, body, unanswered.current.identity)
    unanswered.current = null
    return result
  }
}

async function sendWithRetries<TBody, TResult>(
  send: SendBooking<TBody, TResult>,
  body: TBody,
  identity: RequestIdentity | undefined,
): Promise<TResult> {
  // Without an identifier, sending again could book twice.
  for (const delay of identity ? RETRY_DELAYS_MS : []) {
    try {
      return await send(body, identity)
    } catch (error) {
      if (!(error instanceof ApiError && error.isOutcomeUnknown)) throw error
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  return send(body, identity)
}

/** Browsers only offer identifiers on https and localhost; elsewhere the booking goes without one. */
function newIdentity(): RequestIdentity | undefined {
  return 'randomUUID' in crypto
    ? { idempotencyKey: crypto.randomUUID(), retrySecret: randomHex(32) }
    : undefined
}

function randomHex(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}
