import { describe, expect, it } from 'vitest'
import { parseAmount } from '../forms/fieldRules'
import { formatAmount, formatMoney } from './money'

describe('money', () => {
  it('shows cents only when there are any, always with two digits', () => {
    expect(formatMoney(15000)).toMatch(/^\$\s15\.000$/)
    expect(formatMoney(12500.5)).toMatch(/^\$\s12\.500,50$/)
  })

  it.each([800, 6000, 12500.5, 1250000])(
    'writes %d in a field so that it is read back',
    (amount) => {
      expect(parseAmount(formatAmount(amount))).toBe(amount)
    },
  )
})
