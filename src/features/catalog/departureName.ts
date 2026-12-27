import { formatTime } from '../../shared/format/dates'
import type { Departure } from './types'

/** "03:00 · Rojas a Capital", or only the time without a route. */
export function departureName({
  departureTime,
  route,
}: Pick<Departure, 'departureTime' | 'route'>): string {
  return [formatTime(departureTime), route].filter(Boolean).join(' · ')
}
