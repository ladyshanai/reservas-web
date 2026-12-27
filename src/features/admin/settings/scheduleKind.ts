import { OFFERING_CODES } from '../../catalog'
import type { AdminOffering } from '../types'

/** What a weekly rule of a service has (same rule as the backend). */
export interface ScheduleKind {
  /** False when the time is agreed per trip (exclusive): the rule only enables the day. */
  readonly hasFixedTime: boolean
  /** False when its departures only carry parcels. */
  readonly hasSeats: boolean
}

export function scheduleKindOf({ code }: Pick<AdminOffering, 'code'>): ScheduleKind {
  return {
    hasFixedTime: code !== OFFERING_CODES.EXCLUSIVE,
    hasSeats: code !== OFFERING_CODES.PARCEL,
  }
}
