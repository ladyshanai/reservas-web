import { apiRequest } from '../../../shared/api'
import type { PublicCompany } from '../types'

export function getPublicCompany(slug: string, signal?: AbortSignal): Promise<PublicCompany> {
  return apiRequest<PublicCompany>(`/public/companies/${encodeURIComponent(slug)}`, { signal })
}
