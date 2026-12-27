import { useQuery, type QueryClient } from '@tanstack/react-query'
import { getCompanySlug } from '../../../shared/config/company'
import type { ContactChannel } from '../../../shared/booking/types'
import type { PublicOffering } from '../types'
import { getPublicCompany } from '../api/companyApi'

/** One company per address: a single entry. */
export function companyKey() {
  return ['company', getCompanySlug()] as const
}

/** After changing what visitors see: skips the browser's cache, which keeps the old answer for a minute. */
export function refreshCompany(queryClient: QueryClient): Promise<void> {
  return queryClient.prefetchQuery({
    queryKey: companyKey(),
    queryFn: ({ signal }) => getPublicCompany(signal, 'reload'),
    staleTime: 0,
  })
}

/** The company of this address. Brand and catalog change rarely: cached for 5 minutes. */
export function useCompany() {
  return useQuery({
    queryKey: companyKey(),
    queryFn: ({ signal }) => getPublicCompany(signal),
    staleTime: 5 * 60_000,
  })
}

/** A service as the company offers it to visitors; undefined while loading or if it is not offered. */
export function usePublicOffering(code: string): PublicOffering | undefined {
  return useCompany().data?.offerings.find((offering) => offering.code === code)
}

const NO_CHANNELS: readonly ContactChannel[] = []

/** How the company sends the booking code by itself. None while it is not known: better not to promise anything. */
export function useMessageChannels(): readonly ContactChannel[] {
  return useCompany().data?.messageChannels ?? NO_CHANNELS
}
