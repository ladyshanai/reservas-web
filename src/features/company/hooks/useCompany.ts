import { useQuery } from '@tanstack/react-query'
import { getCompanySlug } from '../../../shared/config/company'
import { getPublicCompany } from '../api/companyApi'

/** One company per deployment: a single entry. */
export function companyKey() {
  return ['company', getCompanySlug()] as const
}

/** The company this deployment serves. Brand and catalog change rarely: cached for 5 minutes. */
export function useCompany() {
  return useQuery({
    queryKey: companyKey(),
    queryFn: ({ signal }) => getPublicCompany(signal),
    staleTime: 5 * 60_000,
  })
}
