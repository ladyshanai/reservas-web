const formatters = new Map<string, Intl.NumberFormat>()

/** "$ 15.000" style amount; currency defaults to Argentine pesos. */
export function formatMoney(amount: number, currency = 'ARS'): string {
  let formatter = formatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency,
      // Whole amounts without decimals ("$ 15.000"), cents only when there are any.
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
    formatters.set(currency, formatter)
  }
  return formatter.format(amount)
}
