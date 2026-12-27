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

/** Moment some hours before a plain date and time, with no time zone: "2026-12-13T03:00". */
export function hoursBefore(isoDate: string, isoTime: string, hours: number): string {
  const moment = parseIsoDate(isoDate)
  const [hour, minute] = isoTime.split(':').map(Number)
  moment.setHours(hour - hours, minute)
  const time = [moment.getHours(), moment.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
  return `${toIsoDate(moment)}T${time}`
}

/** True once a plain date and time is over, on the clock of this device. */
export function isPastMoment(isoMoment: string): boolean {
  const [date, time] = isoMoment.split('T')
  return new Date() >= new Date(`${date}T${formatTime(time)}:00`)
}

/** Plain date and time: "las 03:00 del domingo 13/12/2026". */
export function formatMoment(isoMoment: string): string {
  const [date, time] = isoMoment.split('T')
  return `las ${formatTime(time)} del ${formatWeekdayDate(date)}`
}

/** End of a time to pay: "12:30" if it is today, "12:30 del 15/12/2026" if it is another day. */
export function formatDeadline(isoInstant: string, today: string): string {
  const day = toIsoDate(new Date(isoInstant))
  const time = formatClockTime(isoInstant)
  return day === today ? time : `${time} del ${formatShortDate(day)}`
}

/** First day of the month of the given date, as "YYYY-MM-01". */
export function startOfMonth(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`
}

/** Same day count moved by whole months, always landing on the 1st: "2026-12-01" + 1 -> "2027-01-01". */
export function addMonths(isoMonthStart: string, months: number): string {
  const date = parseIsoDate(isoMonthStart)
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + months, 1))
}

/** Every day of the month, as "YYYY-MM-DD". */
export function daysOfMonth(isoMonthStart: string): string[] {
  const first = parseIsoDate(isoMonthStart)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => toIsoDate(addDays(first, index)))
}

/** "Lunes 14 de diciembre", for titles. */
export function formatDayTitle(isoDate: string): string {
  const text = formatLongDate(isoDate)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const SHORT_DATE = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** "14/12/2026" (DD/MM/YYYY), for lists and summaries. The API keeps "YYYY-MM-DD". */
export function formatShortDate(isoDate: string): string {
  return SHORT_DATE.format(parseIsoDate(isoDate))
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar date written "YYYY-MM-DD" ("2026-02-31" is not one). */
export function isIsoDate(text: string): boolean {
  return ISO_DATE.test(text) && toIsoDate(parseIsoDate(text)) === text
}

/** What people type, "24/12/2026" or "1/5/2026", as "YYYY-MM-DD"; null if it is not a real date. */
export function parseShortDate(text: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim())
  if (!match) return null
  const isoDate = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  return isIsoDate(isoDate) ? isoDate : null
}

const WEEKDAY = new Intl.DateTimeFormat('es-AR', { weekday: 'long' })

/** "lunes 14/12/2026" */
export function formatWeekdayDate(isoDate: string): string {
  return `${WEEKDAY.format(parseIsoDate(isoDate))} ${formatShortDate(isoDate)}`
}
