import { apiRequest, publicPath } from '../../../shared/api'
import type { PublicCompany } from '../types'

export function getPublicCompany(
  signal?: AbortSignal,
  cache?: RequestCache,
): Promise<PublicCompany> {
  return apiRequest<PublicCompany>(publicPath(), { signal, cache })
}
