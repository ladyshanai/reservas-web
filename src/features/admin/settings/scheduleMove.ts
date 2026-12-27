import { formatTime } from '../../../shared/format/dates'
import type { Schedule, ScheduleValues } from './types'

/** "03:00 · Rojas a Capital", as customers know a departure. */
function departureName(time: string | null | undefined, route: string | null | undefined): string {
  return [time && formatTime(time), route || 'sin recorrido'].filter(Boolean).join(' · ')
}

export interface ScheduleMove {
  readonly from: string
  readonly to: string
}

/** What customers would notice of an edit: the time or the route. null when only the capacity changes. */
export function scheduleMove(
  { departureTime, route }: Schedule,
  values: ScheduleValues,
  /** Name of the route in values. */
  newRoute: string | null,
): ScheduleMove | null {
  const from = departureName(departureTime, route)
  const to = departureName(values.departureTime, newRoute)
  return from === to ? null : { from, to }
}
