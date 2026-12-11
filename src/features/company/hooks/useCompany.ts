import { useQuery } from '@tanstack/react-query'
import { getCompanySlug } from '../../../shared/config/company'
import { getPublicCompany } from '../api/companyApi'

/** The company this deployment serves. Brand and catalog change rarely: cached for 5 minutes. */
export function useCompany() {
  const slug = getCompanySlug()
  return useQuery({
    queryKey: ['company', slug],
    queryFn: ({ signal }) => getPublicCompany(slug, signal),
    staleTime: 5 * 60_000,
  })
}
