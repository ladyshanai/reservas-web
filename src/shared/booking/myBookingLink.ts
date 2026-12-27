import { normalizeBookingCode } from '../format/bookingCode'
import { MY_BOOKING_PATH } from '../routing/paths'

const CODE_PARAM = 'codigo'

/**
 * "Mis reservas" opened on a booking. The code goes after "#", which browsers never send to the server.
 * It is not a secret: what the page shows depends on the access this browser has.
 */
export function myBookingPath(code: string): string {
  return `${MY_BOOKING_PATH}#${new URLSearchParams({ [CODE_PARAM]: code })}`
}

/** The code in the hash of "Mis reservas", or null if there is none or it cannot be one. */
export function bookingCodeInHash(hash: string): string | null {
  const code = new URLSearchParams(hash.replace(/^#/, '')).get(CODE_PARAM)
  return code === null ? null : normalizeBookingCode(code)
}
