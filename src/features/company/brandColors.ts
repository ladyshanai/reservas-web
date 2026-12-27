import type { PublicCompany } from './types'

/** Same fallbacks as app/theme.css. */
export const DEFAULT_PRIMARY = '#1d4ed8'
export const DEFAULT_ACCENT = '#facc15'
/** Text colors of app/theme.css (ink and white): the one that reads better wins. */
const DARK_TEXT = '#0f172a'
const LIGHT_TEXT = '#ffffff'
/** Background of the website (canvas in app/theme.css). */
const PAGE_BACKGROUND = '#f8fafc'
/** WCAG 2.2 AA for text. */
const MIN_TEXT_CONTRAST = 4.5

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** Only "#rrggbb" reaches the CSS: anything else keeps the colors of app/theme.css. */
export function safeColor(color: string | null | undefined): string | null {
  return color && HEX_COLOR.test(color) ? color : null
}

function channelsOf(hexColor: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hexColor.slice(start, start + 2), 16))
}

function relativeLuminance(hexColor: string): number {
  const [red, green, blue] = channelsOf(hexColor).map((value) => {
    const channel = value / 255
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

/**
 * Whether a primary color can be read as a link on the website. Same rule as the backend, which
 * rejects the ones that cannot.
 */
export function isReadablePrimary(color: string): boolean {
  return contrastRatio(color, PAGE_BACKGROUND) >= MIN_TEXT_CONTRAST
}

/** The closest darker tone of the color that can be read; the same color if it already can. */
export function readableTone(color: string): string {
  let tone = color
  while (!isReadablePrimary(tone)) {
    const darker = channelsOf(tone).map((value) => Math.floor(value * 0.96))
    tone = `#${darker.map((value) => value.toString(16).padStart(2, '0')).join('')}`
  }
  return tone
}

/** Theme tokens a company replaces (see app/theme.css); null keeps the default one. */
export function brandTokens({
  primaryColor,
  secondaryColor,
}: Pick<PublicCompany, 'primaryColor' | 'secondaryColor'>) {
  const primary = safeColor(primaryColor)
  const accent = safeColor(secondaryColor)
  return {
    '--color-brand': primary,
    '--color-on-brand': primary && readableTextOn(primary),
    '--color-brand-accent': accent,
    '--color-on-accent': accent && readableTextOn(accent),
  }
}
