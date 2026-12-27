import { useEffect } from 'react'
import { brandTokens, DEFAULT_ACCENT, DEFAULT_PRIMARY, safeColor } from '../brandColors'
import { companyInitials, initialsIconUrl } from '../companyMark'
import type { PublicCompany } from '../types'

export const DEFAULT_TITLE = 'Reservas'

/** Only https or same-origin images: never javascript:, data: or plain http. */
export function safeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('/') && !url.startsWith('//')) return url
  return url.startsWith('https://') ? url : null
}

/** Tab icon: the company's logo, or its initials in its colors. Null keeps the app icon. */
function companyIconUrl(company: PublicCompany): string | null {
  const logoUrl = safeImageUrl(company.logoUrl)
  if (logoUrl) return logoUrl
  const initials = companyInitials(company.name)
  if (!initials) return null
  const background = safeColor(company.primaryColor) ?? DEFAULT_PRIMARY
  const foreground = safeColor(company.secondaryColor) ?? DEFAULT_ACCENT
  return initialsIconUrl(initials, background, foreground)
}

/** Applies the company's icon to the browser tab and its colors to the theme. */
export function useBrandTheme(company: PublicCompany | undefined) {
  useEffect(() => {
    if (!company) return
    const root = document.documentElement.style
    const colors = brandTokens(company)
    for (const [name, value] of Object.entries(colors)) {
      if (value) root.setProperty(name, value)
    }
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    const appIcon = icon?.getAttribute('href')
    const iconUrl = companyIconUrl(company)
    if (icon && iconUrl) icon.href = iconUrl
    return () => {
      for (const name of Object.keys(colors)) root.removeProperty(name)
      if (icon && appIcon) icon.setAttribute('href', appIcon)
    }
  }, [company])
}
