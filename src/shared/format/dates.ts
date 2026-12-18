/**
 * The backend sends plain dates ("2026-12-14") and times ("03:00:00") without time zone.
 * They are handled as calendar values: never parsed with `new Date("2026-12-14")`,
 * which would read them as UTC and could show the previous day.
 */

/** Local calendar date as "YYYY-MM-DD". */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

/** Parses "YYYY-MM-DD" as a local calendar date (midnight). */
export function parseIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const LONG_DATE = new Intl.DateTimeFormat('es-AR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/** "lunes 14 de diciembre" */
export function formatLongDate(isoDate: string): string {
  return LONG_DATE.format(parseIsoDate(isoDate)).replace(',', '')
}

/** "03:00:00" -> "03:00" */
export function formatTime(isoTime: string): string {
  return isoTime.slice(0, 5)
}

const MONTH_YEAR = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })

/** "diciembre de 2026" */
export function formatMonthYear(isoDate: string): string {
  return MONTH_YEAR.format(parseIsoDate(isoDate))
}

const CLOCK = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

/** Moment with time zone ("2026-12-14T15:30:00Z") as local clock time: "12:30". */
export function formatClockTime(isoInstant: string): string {
  return CLOCK.format(new Date(isoInstant))
}
