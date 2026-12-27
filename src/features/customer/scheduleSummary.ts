import type { PublicOffering, PublicSchedule } from '../company'
import { DAY_LABELS, type DayOfWeek } from '../../shared/format/weekdays'

const DAY_LIST = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * Days of the week a service usually runs. One that travels in the departures of another (parcels)
 * has the days of that one. Null when they are not known.
 */
export function serviceDays(
  { schedules, travelsWith }: PublicOffering,
  offerings: readonly PublicOffering[],
): string | null {
  const own = travelsWith
    ? offerings.find(({ name }) => name === travelsWith)?.schedules
    : schedules
  return own?.length ? weekdaysText(own) : null
}

/** "lunes, miércoles y viernes", or from three in a row, which is shorter, "lunes a viernes". */
export function weekdaysText(schedules: readonly Pick<PublicSchedule, 'dayOfWeek'>[]): string {
  const days: DayOfWeek[] = [...new Set(schedules.map(({ dayOfWeek }) => dayOfWeek))].sort()
  const names = days.map((day) => DAY_LABELS[day].toLowerCase())
  const areInARow = days.every((day, index) => index === 0 || day === days[index - 1] + 1)
  return areInARow && days.length > 2 ? `${names[0]} a ${names.at(-1)}` : DAY_LIST.format(names)
}
