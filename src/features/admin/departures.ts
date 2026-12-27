import type { AdminSlot, AgendaSlot, DoorToDoorBooking } from './types'

/** A departure with the bookings to show under it. */
export interface Departure {
  readonly key: string
  readonly departureTime: string
  readonly route: string | null
  readonly offeringName: string
  /** Null while the day's departures are not known: then there is no occupancy to show. */
  readonly slot: AdminSlot | null
  readonly bookings: readonly DoorToDoorBooking[]
}

/** Bookings do not bring the id of their departure; service, time and route tell it apart in a day. */
function departureKey(offeringName: string, departureTime: string, route: string | null): string {
  return [departureTime, route ?? '', offeringName].join('|')
}

/** The departures of one kind of service. */
export function departuresOf<T extends { readonly offeringCode: string }>(
  slots: readonly T[],
  offeringCode: string,
): T[] {
  return slots.filter((slot) => slot.offeringCode === offeringCode)
}

/** Every departure of the day in order, with its bookings; departures without bookings stay too. */
export function groupByDeparture(
  bookings: readonly DoorToDoorBooking[],
  slots: readonly AgendaSlot[],
): Departure[] {
  const departures = new Map<string, Departure>()
  for (const { slot, offeringName } of slots) {
    const { departureTime, route } = slot
    const key = departureKey(offeringName, departureTime, route)
    departures.set(key, { key, departureTime, route, offeringName, slot, bookings: [] })
  }
  for (const booking of bookings) {
    const { offeringName, departureTime, route } = booking
    const key = departureKey(offeringName, departureTime, route)
    const departure = departures.get(key) ?? {
      key,
      departureTime,
      route,
      offeringName,
      slot: null,
      bookings: [],
    }
    departures.set(key, { ...departure, bookings: [...departure.bookings, booking] })
  }
  return [...departures.values()].sort((a, b) => a.departureTime.localeCompare(b.departureTime))
}

export function freeSeats(slot: AdminSlot): number {
  return Math.max(0, seatsOf(slot) - slot.bookedSeats)
}

/** A departure that only carries parcels has none. */
function seatsOf({ capacity }: AdminSlot): number {
  return capacity ?? 0
}

/** Dates and times come without time zone: they are compared with the local clock. */
export function hasDeparted(slot: AdminSlot, now: Date): boolean {
  const [year, month, day] = slot.date.split('-').map(Number)
  const [hours, minutes] = slot.departureTime.split(':').map(Number)
  return new Date(year, month - 1, day, hours, minutes) <= now
}

export interface DaySummary {
  readonly confirmedBookings: number
  readonly activeDepartures: number
  readonly bookedSeats: number
  readonly capacity: number
  /** Seats that can still be sold, or null when every departure has already left. */
  readonly freeSeats: number | null
}

/** Numbers of the day, counted from its departures. Cancelled departures do not count. */
export function summarizeDay(slots: readonly AgendaSlot[], now: Date): DaySummary {
  const active = slots.filter(({ slot }) => slot.status === 'ACTIVE')
  const upcoming = active.filter(({ slot }) => !hasDeparted(slot, now))
  const sum = (items: readonly AgendaSlot[], valueOf: (slot: AdminSlot) => number) =>
    items.reduce((total, { slot }) => total + valueOf(slot), 0)
  return {
    confirmedBookings: active
      .flatMap(({ passengers }) => passengers)
      .filter(({ status }) => status === 'CONFIRMED').length,
    activeDepartures: active.length,
    bookedSeats: sum(active, (slot) => slot.bookedSeats),
    capacity: sum(active, seatsOf),
    freeSeats: upcoming.length === 0 ? null : sum(upcoming, freeSeats),
  }
}
