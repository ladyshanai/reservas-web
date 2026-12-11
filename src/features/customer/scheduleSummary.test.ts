import { describe, expect, it } from 'vitest'
import { summarizeSchedules } from './scheduleSummary'

describe('summarizeSchedules', () => {
  it('groups days that share time and route', () => {
    expect(
      summarizeSchedules([
        { dayOfWeek: 1, departureTime: '03:00:00', route: 'Rojas a Capital' },
        { dayOfWeek: 1, departureTime: '16:00:00', route: 'Capital a Rojas' },
        { dayOfWeek: 5, departureTime: '03:00:00', route: 'Rojas a Capital' },
      ]),
    ).toEqual([
      { detail: '03:00 · Rojas a Capital', days: 'lunes y viernes' },
      { detail: '16:00 · Capital a Rojas', days: 'lunes' },
    ])
  })

  it('says the time is agreed when there is none', () => {
    expect(
      summarizeSchedules([
        { dayOfWeek: 2, departureTime: null, route: null },
        { dayOfWeek: 4, departureTime: null, route: null },
        { dayOfWeek: 6, departureTime: null, route: null },
      ]),
    ).toEqual([{ detail: 'Horario a convenir', days: 'martes, jueves y sábado' }])
  })
})
