import { describe, expect, it } from 'vitest'
import type { DayOfWeek } from '../../shared/format/weekdays'
import { company } from '../../test/handlers'
import type { PublicOffering } from '../company'
import { serviceDays, weekdaysText } from './scheduleSummary'

const on = (...days: DayOfWeek[]) => weekdaysText(days.map((dayOfWeek) => ({ dayOfWeek })))

describe('weekdaysText', () => {
  it('names each day once, in order, however many departures it has', () => {
    expect(on(5, 1, 1, 5)).toBe('lunes y viernes')
    expect(on(2)).toBe('martes')
  })

  it('shortens three or more days in a row', () => {
    expect(on(1, 2, 3, 4, 5)).toBe('lunes a viernes')
    expect(on(5, 6)).toBe('viernes y sábado')
    expect(on(1, 2, 3, 5)).toBe('lunes, martes, miércoles y viernes')
  })
})

describe('serviceDays', () => {
  const offerings = company.offerings as unknown as readonly PublicOffering[]
  const [parcel, doorToDoor, exclusive] = offerings

  it('takes the days of the service it travels with', () => {
    expect(serviceDays(doorToDoor, offerings)).toBe('lunes, miércoles y viernes')
    expect(serviceDays(parcel, offerings)).toBe('lunes, miércoles y viernes')
    expect(serviceDays(exclusive, offerings)).toBe('martes y domingo')
  })

  it('says nothing when the days are not known', () => {
    expect(serviceDays(parcel, [parcel])).toBeNull()
    expect(serviceDays({ ...exclusive, schedules: [] }, offerings)).toBeNull()
  })
})
