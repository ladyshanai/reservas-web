import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { addDays, toIsoDate } from '../../../shared/format/dates'
import { getOfferingRates, getOfferings, getSlots } from '../api/catalogApi'
import { catalogKeys } from './catalogKeys'

/** Every active offering of the company. */
export function useOfferings() {
  return useQuery({
    queryKey: catalogKeys.offerings,
    queryFn: ({ signal }) => getOfferings(signal),
  })
}

/** Active offerings of one kind (see OFFERING_CODES), e.g. the door to door ones. */
export function useOfferingsWithCode(code: string) {
  return useQuery({
    queryKey: catalogKeys.offerings,
    queryFn: ({ signal }) => getOfferings(signal),
    select: (offerings) => offerings.filter((offering) => offering.code === code),
  })
}

export function useSlots(offeringId: number | null, from: string, to: string) {
  return useQuery({
    queryKey: catalogKeys.slots(offeringId ?? 0, from, to),
    queryFn: ({ signal }) => getSlots(offeringId!, { from, to }, signal),
    enabled: offeringId !== null,
  })
}

export function useOfferingRates(offeringId: number | null) {
  return useQuery({
    queryKey: catalogKeys.rates(offeringId ?? 0),
    queryFn: ({ signal }) => getOfferingRates(offeringId!, signal),
    enabled: offeringId !== null,
  })
}

function rangeFromToday(days: number) {
  const today = new Date()
  return { from: toIsoDate(today), to: toIsoDate(addDays(today, days)) }
}

/** Date range from today, fixed for the lifetime of the component. */
export function useUpcomingRange(days: number) {
  const [range] = useState(() => rangeFromToday(days))
  return range
}
