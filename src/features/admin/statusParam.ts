import type { BookingStatus } from '../../shared/booking/bookingStatus'

/** The chosen status lives in the URL (?estado=CONFIRMED): reload and back keep it. */
export const STATUS_PARAM = 'estado'
const ALL_STATUSES = 'todos'

/** Only the page's own statuses are used (null is "Todos"); anything else falls back to the default. */
export function parseStatusParam(
  param: string | null,
  statuses: readonly BookingStatus[],
  defaultStatus: BookingStatus,
): BookingStatus | null {
  if (param === ALL_STATUSES) return null
  return statuses.find((status) => status === param) ?? defaultStatus
}

export function toStatusParam(status: BookingStatus | null): string {
  return status ?? ALL_STATUSES
}
