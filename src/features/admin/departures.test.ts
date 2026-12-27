import { describe, expect, it } from 'vitest'
import { groupByDeparture, hasDeparted, summarizeDay } from './departures'
import type { AdminSlot, AgendaPassenger, AgendaSlot, DoorToDoorBooking } from './types'

const NOON = new Date(2026, 11, 14, 12)

function agendaSlot(
  slot: Partial<AdminSlot> = {},
  passengers: readonly AgendaPassenger[] = [],
): AgendaSlot {
  return {
    slot: {
      id: 1,
      date: '2026-12-14',
      departureTime: '03:00:00',
      route: 'Rojas a Capital',
      capacity: 4,
      bookedSeats: 1,
      status: 'ACTIVE',
      ...slot,
    },
    offeringCode: 'DOOR_TO_DOOR',
    offeringName: 'Puerta a puerta',
    passengers,
    parcelsClosed: false,
  }
}

function booking(bookingId: number, departureTime: string, route: string): DoorToDoorBooking {
  return {
    bookingId,
    bookingCode: '55PQRSTU',
    status: 'CONFIRMED',
    seats: 1,
    customer: { name: 'Ana Pérez', phone: '2474 111222', email: null },
    date: '2026-12-14',
    departureTime,
    route,
    offeringName: 'Puerta a puerta',
    originAddress: 'San Martín 123',
    destinationAddress: 'Aeroparque',
    flightCode: null,
    appliedPrice: 15000,
    paymentDueAt: null,
    paymentMethod: null,
    payment: null,
  }
}

const back = agendaSlot({ id: 2, departureTime: '16:00:00', route: 'Capital a Rojas' })

describe('groupByDeparture', () => {
  it('puts each booking under its departure, in order, and keeps the empty ones', () => {
    const groups = groupByDeparture(
      [booking(1, '03:00:00', 'Rojas a Capital'), booking(2, '03:00:00', 'Rojas a Capital')],
      [back, agendaSlot()],
    )

    expect(groups.map(({ slot, bookings }) => [slot?.id, bookings.length])).toEqual([
      [1, 2],
      [2, 0],
    ])
  })

  it('tells apart two routes that leave at the same time', () => {
    const groups = groupByDeparture(
      [booking(1, '03:00:00', 'Rojas a Capital'), booking(2, '03:00:00', 'Capital a Rojas')],
      [],
    )

    expect(groups).toHaveLength(2)
    expect(groups.every(({ slot }) => slot === null)).toBe(true)
  })
})

describe('hasDeparted', () => {
  it('compares the departure with the local clock', () => {
    expect(hasDeparted(agendaSlot().slot, NOON)).toBe(true)
    expect(hasDeparted(back.slot, NOON)).toBe(false)
  })
})

describe('summarizeDay', () => {
  it('counts confirmed bookings and only the seats that can still be sold', () => {
    const slots = [
      agendaSlot({ bookedSeats: 2 }, [
        { bookingId: 1, status: 'CONFIRMED' },
        { bookingId: 2, status: 'PENDING_PAYMENT' },
      ]),
      back,
      agendaSlot({ id: 3, departureTime: '18:00:00', status: 'CANCELLED', bookedSeats: 0 }),
    ]

    expect(summarizeDay(slots, NOON)).toEqual({
      confirmedBookings: 1,
      activeDepartures: 2,
      bookedSeats: 3,
      capacity: 8,
      freeSeats: 3,
    })
  })

  it('has no free seats to offer once every departure left', () => {
    expect(summarizeDay([agendaSlot()], NOON).freeSeats).toBeNull()
  })
})
