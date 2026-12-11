const CONNECTORS = new Set(['y', 'e', 'de', 'del', 'la', 'las', 'el', 'los'])
const ACRONYM = /^[\p{Lu}\p{N}]{2,3}$/u

/** Only letters and digits of a word: safe to place inside SVG or HTML text. */
function lettersOf(word: string): string {
  return word.replace(/[^\p{L}\p{N}]/gu, '')
}

/**
 * Initials for the generic logo of a company without its own logo.
 * "CS viajes y comisiones" -> "CS" (leading acronym); "Traslados del Sur" -> "TS".
 */
export function companyInitials(name: string): string {
  const words = name.split(/\s+/).map(lettersOf).filter(Boolean)
  if (words.length === 0) return ''
  if (ACRONYM.test(words[0])) return words[0]
  return words
    .filter((word) => !CONNECTORS.has(word.toLowerCase()))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/** Square icon with the initials, for the browser tab. Colors must already be validated. */
export function initialsIconUrl(initials: string, background: string, foreground: string): string {
  const fontSize = initials.length > 2 ? 22 : 28
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<rect width="64" height="64" rx="14" fill="${background}"/>` +
    `<text x="32" y="33" fill="${foreground}" font-family="system-ui,sans-serif" font-size="${fontSize}" ` +
    `font-weight="700" text-anchor="middle" dominant-baseline="central">${lettersOf(initials)}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
