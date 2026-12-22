/** Whole amounts without decimals ("15.000"); cents, when there are any, always two ("15.000,50"). */
const DECIMALS = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  trailingZeroDisplay: 'stripIfInteger',
} as const

const formatters = new Map<string, Intl.NumberFormat>()

/** "$ 15.000" style amount; currency defaults to Argentine pesos. */
export function formatMoney(amount: number, currency = 'ARS'): string {
  let formatter = formatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      ...DECIMALS,
    })
    formatters.set(currency, formatter)
  }
  return formatter.format(amount)
}

const AMOUNT = new Intl.NumberFormat('es-AR', DECIMALS)

/** "15.000": an amount as people type it, to start a MoneyField. Read back with parseAmount. */
export function formatAmount(amount: number): string {
  return AMOUNT.format(amount)
}
