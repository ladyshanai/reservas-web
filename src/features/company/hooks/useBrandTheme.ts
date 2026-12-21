import { useEffect } from 'react'
import { companyInitials, initialsIconUrl } from '../companyMark'
import type { PublicCompany } from '../types'

export const DEFAULT_TITLE = 'Reservas'

/** Same fallbacks as app/theme.css. */
const DEFAULT_PRIMARY = '#1d4ed8'
const DEFAULT_ACCENT = '#facc15'
/** Text colors of app/theme.css (ink and white): the one that reads better wins. */
const DARK_TEXT = '#0f172a'
const LIGHT_TEXT = '#ffffff'

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** Only "#rrggbb" reaches the CSS: anything else keeps the colors of index.css. */
export function safeColor(color: string | null | undefined): string | null {
  return color && HEX_COLOR.test(color) ? color : null
}

function relativeLuminance(hexColor: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hexColor.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  )
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Text color for a company color used as a background (WCAG contrast): dark text on light
 * colors (e.g. yellow), white on dark ones. Expects a color already checked by safeColor.
 */
export function readableTextOn(background: string): string {
  return contrastRatio(background, DARK_TEXT) >= contrastRatio(background, LIGHT_TEXT)
    ? DARK_TEXT
    : LIGHT_TEXT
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
    const primary = safeColor(company.primaryColor)
    const accent = safeColor(company.secondaryColor)
    const colors = {
      '--color-brand': primary,
      '--color-on-brand': primary && readableTextOn(primary),
      '--color-brand-accent': accent,
      '--color-on-accent': accent && readableTextOn(accent),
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
