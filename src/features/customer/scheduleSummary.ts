import type { PublicSchedule } from '../company'
import { formatTime } from '../../shared/format/dates'
import { DAY_LABELS } from '../../shared/format/weekdays'

export interface ScheduleLine {
  /** "lunes, miércoles y viernes" */
  readonly days: string
  /** "03:00 · Rojas a Capital", or "Horario a convenir" */
  readonly detail: string
}

const DAY_LIST = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

/**
 * Groups the weekly schedule by time and route: "lunes, miércoles y viernes · 03:00 · Rojas a
 * Capital". Expects the schedules sorted by day and time, as the backend sends them.
 */
export function summarizeSchedules(schedules: readonly PublicSchedule[]): ScheduleLine[] {
  const groups = new Map<string, { detail: string; days: string[] }>()
  for (const { dayOfWeek, departureTime, route } of schedules) {
    const time = departureTime ? formatTime(departureTime) : 'Horario a convenir'
    const detail = route ? `${time} · ${route}` : time
    const group = groups.get(detail) ?? { detail, days: [] }
    group.days.push(DAY_LABELS[dayOfWeek].toLowerCase())
    groups.set(detail, group)
  }
  return [...groups.values()]
    .sort((a, b) => a.detail.localeCompare(b.detail))
    .map(({ detail, days }) => ({ detail, days: DAY_LIST.format(days) }))
}
