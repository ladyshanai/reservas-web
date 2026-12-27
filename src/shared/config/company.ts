/** Domain under which each company has its website: "empresa.dominio.com" ("empresa.localhost" in development). */
const DEFAULT_BASE_DOMAIN = 'localhost'

/**
 * Single place that knows which company this page is about: the one in its address. An address without a company
 * (plain "localhost:5173") takes the one of VITE_COMPANY_SLUG, if it is set. Null when there is none.
 */
export function findCompanySlug(hostname: string = window.location.hostname): string | null {
  const suffix = `.${import.meta.env.VITE_BASE_DOMAIN?.trim() || DEFAULT_BASE_DOMAIN}`
  if (hostname.endsWith(suffix)) {
    const label = hostname.slice(0, -suffix.length)
    // "a.b.dominio.com" is nobody's address.
    return label !== '' && !label.includes('.') ? label : null
  }
  return import.meta.env.VITE_COMPANY_SLUG?.trim() || null
}

/** For whatever runs inside the pages of a company: the app does not show them without one (see RootLayout). */
export function getCompanySlug(): string {
  const slug = findCompanySlug()
  if (slug === null) {
    throw new Error('This address has no company.')
  }
  return slug
}
