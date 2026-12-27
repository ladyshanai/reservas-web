import type { BookingStatus } from '../../shared/booking/bookingStatus'
import { ADMIN_DOOR_TO_DOOR_PATH, ADMIN_EXCLUSIVE_TRIPS_PATH, ADMIN_PARCELS_PATH } from './paths'
import { STATUS_PARAM, toStatusParam } from './statusParam'

/** Filters the sections read from the URL. */
export const DATE_PARAM = 'fecha'
export const FROM_PARAM = 'desde'
export const TO_PARAM = 'hasta'
/** The page people see starts at 1 (?pagina=2). */
export const PAGE_PARAM = 'pagina'

/** Id of a departure on its day's page, to link straight to it. */
export function departureAnchor(slotId: number): string {
  return `salida-${slotId}`
}

function withParams(path: string, params: Record<string, string>): string {
  return `${path}?${new URLSearchParams(params)}`
}

export function doorToDoorLink(date: string, status: BookingStatus | null): string {
  return withParams(ADMIN_DOOR_TO_DOOR_PATH, {
    [DATE_PARAM]: date,
    [STATUS_PARAM]: toStatusParam(status),
  })
}

interface LinkDates {
  readonly from?: string
  readonly to?: string
}

function dateParams({ from, to }: LinkDates): Record<string, string> {
  return { ...(from && { [FROM_PARAM]: from }), ...(to && { [TO_PARAM]: to }) }
}

/** Every booking of one departure. */
export function departureLink(date: string, slotId: number): string {
  return `${doorToDoorLink(date, null)}#${departureAnchor(slotId)}`
}

export function parcelsLink(status: BookingStatus | null, dates: LinkDates = {}): string {
  return withParams(ADMIN_PARCELS_PATH, {
    [STATUS_PARAM]: toStatusParam(status),
    ...dateParams(dates),
  })
}

export function exclusiveTripsLink(status: BookingStatus | null, dates: LinkDates = {}): string {
  return withParams(ADMIN_EXCLUSIVE_TRIPS_PATH, {
    [STATUS_PARAM]: toStatusParam(status),
    ...dateParams(dates),
  })
}
