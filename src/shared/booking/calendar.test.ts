import { describe, expect, it } from 'vitest'
import { bookingMonths, bookingRange, dayStatusFrom, nextAvailableDay } from './calendar'

describe('months of a booking calendar', () => {
  it('ends in the month of the last day the company takes', () => {
    expect(bookingMonths('2026-12-10', 7)).toEqual({ first: '2026-12-01', last: '2026-12-01' })
    expect(bookingMonths('2026-12-10', 30)).toEqual({ first: '2026-12-01', last: '2027-01-01' })
  })

  it('goes as far as any company can while the limit is not known', () => {
    expect(bookingMonths('2026-12-10').last).toBe('2027-03-01')
  })
})

describe('days of a booking calendar', () => {
  const days = [
    { date: '2026-12-10', status: 'FULL' },
    { date: '2026-12-11', status: 'CLOSED' },
    { date: '2026-12-14', status: 'AVAILABLE' },
  ] as const

  it('asks for all of them at once, up to what the backend answers', () => {
    expect(bookingRange('2026-12-10', 30)).toEqual({ from: '2026-12-10', to: '2027-01-09' })
    expect(bookingRange('2026-12-10', 365).to).toBe(bookingRange('2026-12-10').to)
  })

  it('says what each day is', () => {
    const status = dayStatusFrom(days, '2026-12-10')
    expect(['09', '10', '11', '12', '14'].map((day) => status(`2026-12-${day}`))).toEqual([
      'past',
      'full',
      'closed',
      'unavailable',
      'available',
    ])
  })

  it('finds the first one with room', () => {
    expect(nextAvailableDay(days)).toBe('2026-12-14')
    expect(nextAvailableDay(days.slice(0, 2))).toBeNull()
  })
})
