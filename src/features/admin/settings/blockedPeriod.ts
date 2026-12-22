import { formatShortDate, formatWeekdayDate, parseIsoDate } from '../../../shared/format/dates'
import type { BlockedPeriod } from './types'

type Dates = Pick<BlockedPeriod, 'startDate' | 'endDate'>

const DAY_MS = 24 * 60 * 60 * 1000

/** How many days it covers, both ends included. */
export function countDays({ startDate, endDate }: Dates): number {
  // Rounded: a day with a clock change does not last exactly 24 hours.
  return (
    Math.round((parseIsoDate(endDate).getTime() - parseIsoDate(startDate).getTime()) / DAY_MS) + 1
  )
}

/** "lunes 05/01/2099" for one day, "Del 05/01/2099 al 09/01/2099 (5 días)" for a range. */
export function periodLabel(period: Dates): string {
  return period.startDate === period.endDate
    ? formatWeekdayDate(period.startDate)
    : `Del ${formatShortDate(period.startDate)} al ${formatShortDate(period.endDate)} (${countDays(period)} días)`
}
