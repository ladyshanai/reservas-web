import { describe, expect, it } from 'vitest'
import { addDays, formatLongDate, formatTime, parseIsoDate, toIsoDate } from './dates'
import { formatMoney } from './money'
import { maskPhone } from './phone'

describe('dates', () => {
  it('round-trips calendar dates without shifting the day', () => {
    expect(toIsoDate(parseIsoDate('2026-12-14'))).toBe('2026-12-14')
  })

  it('adds days across month boundaries', () => {
    expect(toIsoDate(addDays(parseIsoDate('2026-12-30'), 3))).toBe('2027-01-02')
  })

  it('formats dates and times in Spanish', () => {
    expect(formatLongDate('2026-12-14')).toBe('lunes 14 de diciembre')
    expect(formatTime('03:00:00')).toBe('03:00')
  })
})

describe('formatMoney', () => {
  it('formats Argentine pesos', () => {
    expect(formatMoney(15000)).toMatch(/^\$\s?15\.000$/)
  })
})

describe('maskPhone', () => {
  it('shows only the last 4 digits', () => {
    expect(maskPhone('2474 55-1234')).toBe('••••1234')
  })
})
