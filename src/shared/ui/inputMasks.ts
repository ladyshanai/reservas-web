/** Pads the parts already closed by a separator: "5/" -> "05/". */
function padClosed(parts: readonly string[]): string[] {
  return parts.map((part, index) =>
    index < parts.length - 1 && part.length === 1 ? `0${part}` : part,
  )
}

/** Adds the slashes of "DD/MM/AAAA" while typing: "24122026" and "24/12/2026" read the same. */
export function maskDate(text: string): string {
  const parts = text.split(/\D+/)
  if (parts.length === 1) {
    const digits = parts[0]
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('/')
  }
  const [day, month = '', year] = padClosed(parts)
  if (year !== undefined) return `${day}/${month}/${year.slice(0, 4)}`
  // "24/122": the month is complete, so the rest is the year.
  return month.length > 2 ? `${day}/${month.slice(0, 2)}/${month.slice(2, 6)}` : `${day}/${month}`
}

/** Adds the colon of "HH:MM" while typing: "0330" and "03:30" read the same. */
export function maskTime(text: string): string {
  const parts = text.split(/\D+/)
  if (parts.length === 1) {
    // "33" is not an hour: the 3 is the hour and the rest are the minutes.
    const digits = Number(parts[0].slice(0, 2)) > 23 ? `0${parts[0]}` : parts[0]
    return [digits.slice(0, 2), digits.slice(2, 4)].filter(Boolean).join(':')
  }
  const [hour, minutes] = padClosed(parts)
  return `${hour}:${minutes.slice(0, 2)}`
}

/** "3:00" -> "03:00", "330" -> "03:30"; anything that is not a time is left as typed. */
export function normalizeTime(text: string): string {
  const match = /^(\d{1,2}):?(\d{2})$/.exec(text.trim())
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : text
}
