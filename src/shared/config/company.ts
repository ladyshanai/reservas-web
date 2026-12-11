/**
 * Single place that knows which company this frontend serves.
 * Today it comes from the build (VITE_COMPANY_SLUG, one deployment per company); moving to
 * a URL segment or a subdomain later only changes this function.
 */
export function getCompanySlug(): string {
  const slug = import.meta.env.VITE_COMPANY_SLUG?.trim()
  if (!slug) {
    throw new Error('VITE_COMPANY_SLUG is not set. Copy .env.example to .env and set it.')
  }
  return slug
}
