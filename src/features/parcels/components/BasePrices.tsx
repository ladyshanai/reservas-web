import { formatMoney } from '../../../shared/format/money'
import { useParcelBasePrices } from '../hooks/useParcelBasePrices'
import { PARCEL_SIZE_LABELS } from '../labels'
import type { ParcelSize } from '../types'

const SIZES = Object.keys(PARCEL_SIZE_LABELS) as ParcelSize[]

/** "Precio base: Chico $ 3.000 · Mediano $ 5.000", for the day of the departure. */
export function BasePrices({ date }: { readonly date: string }) {
  const { priceOn } = useParcelBasePrices()
  const prices = SIZES.flatMap((size) => {
    const amount = priceOn(date, size)
    return amount === null ? [] : [`${PARCEL_SIZE_LABELS[size]} ${formatMoney(amount)}`]
  })
  if (prices.length === 0) {
    return null
  }
  return (
    <p className="text-sm text-slate-600">
      Precio base: {prices.join(' · ')}. La empresa te confirma el precio final.
    </p>
  )
}
