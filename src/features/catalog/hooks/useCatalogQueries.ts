import { useQuery } from '@tanstack/react-query'
import { getOfferingRates, getOfferings, getSlots } from '../api/catalogApi'
import { catalogKeys } from './catalogKeys'

/** Bookable offerings of one kind (see OFFERING_CODES), e.g. the door to door ones. */
export function useOfferingsWithCode(code: string) {
  return useQuery({
    queryKey: catalogKeys.offerings,
    queryFn: ({ signal }) => getOfferings(signal),
    select: (offerings) => offerings.filter((offering) => offering.code === code),
  })
}

/** Departures of a day: the ones with free seats and, if asked, the full ones too. */
export function useDaySlots(
  offeringId: number | null,
  date: string | null,
  { includeFull = false } = {},
) {
  return useQuery({
    queryKey: catalogKeys.daySlots(offeringId ?? 0, date ?? '', includeFull),
    queryFn: ({ signal }) => getSlots(offeringId!, { from: date!, to: date! }, includeFull, signal),
    enabled: offeringId !== null && date !== null,
  })
}

export function useOfferingRates(offeringId: number | null) {
  return useQuery({
    queryKey: catalogKeys.rates(offeringId ?? 0),
    queryFn: ({ signal }) => getOfferingRates(offeringId!, signal),
    enabled: offeringId !== null,
  })
}
