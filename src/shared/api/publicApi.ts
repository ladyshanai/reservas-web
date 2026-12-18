import { getCompanySlug } from '../config/company'

/** Path of the public (no login) API of the company this frontend serves. */
export function publicPath(path = ''): string {
  return `/public/companies/${encodeURIComponent(getCompanySlug())}${path}`
}
