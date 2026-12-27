import { OFFERING_CODES, rateOn } from '../../catalog'
import type { Parcel } from '../../parcels'
import { useRateHistory } from '../settings/hooks/useSettings'
import { useOperationalOfferings } from './useAdminOfferings'

/**
 * Base price loaded for the size, date and route of a parcel, also while the service is closing (customers
 * no longer see its prices then). Null while loading or when it has none.
 */
export function useParcelBasePrice({
  date,
  size,
  routeId,
}: Pick<Parcel, 'date' | 'size' | 'routeId'>): number | null {
  const offerings = useOperationalOfferings()
  const parcelOffering = offerings.data?.find(({ code }) => code === OFFERING_CODES.PARCEL)
  const rates = useRateHistory(parcelOffering?.id ?? null)
  return rates.data ? (rateOn(rates.data, date, { variant: size, routeId })?.amount ?? null) : null
}
