import { describe, expect, it } from 'vitest'
import { isValidAmount, parseAmount } from './fieldRules'

describe('amounts', () => {
  it.each([
    ['15000', 15000],
    ['15000.50', 15000.5],
    ['15000,50', 15000.5],
    ['15.000', 15000],
    ['1.250.000,5', 1250000.5],
    [' 9.500 ', 9500],
    ['9.50', 9.5],
  ])('reads "%s"', (typed, amount) => {
    expect(isValidAmount(typed)).toBe(true)
    expect(parseAmount(typed)).toBe(amount)
  })

  it.each(['', '0', '0,00', '-5', 'abc', '15.00.0', '1.5000', '0.500', '15,000', '99.999.999.999'])(
    'rejects "%s"',
    (typed) => {
      expect(isValidAmount(typed)).toBe(false)
    },
  )
})
