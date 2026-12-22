import { DAYS } from '../../../shared/format/weekdays'
import type { DayOfWeek, Schedule } from './types'

export interface ScheduleGroup {
  readonly day: DayOfWeek
  readonly schedules: readonly Schedule[]
}

/** Schedules under their weekday, Monday first and by time; days without schedules are left out. */
export function groupByWeekday(schedules: readonly Schedule[]): ScheduleGroup[] {
  return DAYS.map((day) => ({
    day,
    schedules: schedules
      .filter((schedule) => schedule.dayOfWeek === day)
      .sort((a, b) => (a.departureTime ?? '').localeCompare(b.departureTime ?? '')),
  })).filter((group) => group.schedules.length > 0)
}
