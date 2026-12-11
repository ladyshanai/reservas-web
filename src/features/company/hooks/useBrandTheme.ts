import { useEffect } from 'react'
import { companyInitials, initialsIconUrl } from '../companyMark'
import type { PublicCompany } from '../types'

export const DEFAULT_TITLE = 'Reservas'

/** Same fallbacks as index.css. */
const DEFAULT_PRIMARY = '#0548b0'
const DEFAULT_ACCENT = '#fde718'

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** Only "#rrggbb" reaches the CSS: anything else keeps the colors of index.css. */
export function safeColor(color: string | null | undefined): string | null {
  return color && HEX_COLOR.test(color) ? color : null
}

/** Only https or same-origin images: never javascript:, data: or plain http. */
export function safeLogoUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('/') && !url.startsWith('//')) return url
  return url.startsWith('https://') ? url : null
}

/** Tab icon: the company's logo, or its initials in its colors. Null keeps the app icon. */
function companyIconUrl(company: PublicCompany): string | null {
  const logoUrl = safeLogoUrl(company.logoUrl)
  if (logoUrl) return logoUrl
  const initials = companyInitials(company.name)
  if (!initials) return null
  const background = safeColor(company.primaryColor) ?? DEFAULT_PRIMARY
  const foreground = safeColor(company.secondaryColor) ?? DEFAULT_ACCENT
  return initialsIconUrl(initials, background, foreground)
}

/** Applies the company name and icon to the browser tab and its colors to the theme. */
export function useBrandTheme(company: PublicCompany | undefined) {
  useEffect(() => {
    if (!company) return
    document.title = company.name
    const root = document.documentElement.style
    const colors = {
      '--color-brand': safeColor(company.primaryColor),
      '--color-brand-accent': safeColor(company.secondaryColor),
    }
    for (const [name, value] of Object.entries(colors)) {
      if (value) root.setProperty(name, value)
    }
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    const appIcon = icon?.getAttribute('href')
    const iconUrl = companyIconUrl(company)
    if (icon && iconUrl) icon.href = iconUrl
    return () => {
      document.title = DEFAULT_TITLE
      for (const name of Object.keys(colors)) root.removeProperty(name)
      if (icon && appIcon) icon.setAttribute('href', appIcon)
    }
  }, [company])
}
