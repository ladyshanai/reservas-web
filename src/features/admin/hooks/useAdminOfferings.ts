import { queryOptions, useQuery } from '@tanstack/react-query'
import { OFFERING_CODES } from '../../catalog'
import type { ServiceCode } from '../../services'
import { getAdminOfferings } from '../api/adminApi'
import type { AdminOffering } from '../types'
import { adminKeys } from './useAdmin'

/** The panel works with it: it takes bookings, or still has some to finish. */
export function isOperational({ status }: AdminOffering): boolean {
  return status !== 'DISABLED'
}

const offeringsQuery = queryOptions({
  queryKey: adminKeys.offerings,
  queryFn: ({ signal }) => getAdminOfferings(signal),
  // After a failure, a section that reads them would ask again on mount, be taken out while it
  // waits, and start over (see useServiceVisibility).
  retryOnMount: false,
})

/** Every service of the company with its state, disabled ones included. */
export function useAdminOfferings() {
  return useQuery(offeringsQuery)
}

const operational = (offerings: AdminOffering[]) => offerings.filter(isOperational)

/** The ones the settings (prices, schedules, blocked days) are about. */
export function useOperationalOfferings() {
  return useQuery({
    ...offeringsQuery,
    select: operational,
  })
}

/** The ones of one kind that take new bookings. */
export function useBookableOfferings(code: ServiceCode) {
  return useQuery({
    ...offeringsQuery,
    select: (offerings) =>
      offerings.filter((offering) => offering.code === code && offering.status === 'ENABLED'),
  })
}

/** Parcels leave on their own departures, not on the ones of another service. */
function hasOwnDepartures({ baseOfferingId }: AdminOffering): boolean {
  return baseOfferingId === null
}

/** Whether new parcels travel on the departures of a service. True until it is known. */
export function useTakesParcels(offeringCode: string): boolean {
  const { data } = useBookableOfferings(OFFERING_CODES.PARCEL)
  return (
    data?.some((parcel) => hasOwnDepartures(parcel) === (offeringCode === OFFERING_CODES.PARCEL)) ??
    true
  )
}

/** Whether the parcels have departures of their own to manage. */
export function useHasParcelDepartures(): boolean {
  const { data } = useAdminOfferings()
  return (
    data?.some(
      (offering) =>
        offering.code === OFFERING_CODES.PARCEL &&
        isOperational(offering) &&
        hasOwnDepartures(offering),
    ) ?? false
  )
}

/**
 * Whether the panel shows a service. Null until the services arrive, so nothing appears just to
 * vanish. If they cannot be loaded every one is shown: the API has the last word on each.
 */
export function useServiceVisibility(): ((code: ServiceCode) => boolean) | null {
  const { data, isError } = useAdminOfferings()
  if (data) {
    return (code) => data.some((offering) => offering.code === code && isOperational(offering))
  }
  return isError ? () => true : null
}
