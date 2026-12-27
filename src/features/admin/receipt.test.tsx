import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BookingStatus } from '../../shared/booking/bookingStatus'
import {
  API,
  admin,
  csrfHandler,
  emptyDoorToDoor,
  loggedInAs,
  problem,
  publicCompany,
} from '../../test/handlers'
import { parcelSearch } from '../../test/parcelSearch'
import { freezeToday, parcelFixture, tripFixture } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import { showWideScreen } from '../../test/viewport'
import { renderReceipt } from '../receipts/image/renderReceipt'
import { doorToDoorReceipt, exclusiveTripReceipt, parcelReceipt } from './receiptBooking'
import type { AdminExclusiveTrip, AdminParcel, DoorToDoorBooking } from './types'

// jsdom has no canvas: the drawing itself is checked in a real browser.
vi.mock('../receipts/image/renderReceipt', () => ({ renderReceipt: vi.fn() }))

const ana = { name: 'Ana Pérez', phone: '2474 111222', email: 'ana@example.com' }

const booking: DoorToDoorBooking = {
  bookingId: 1,
  bookingCode: '55PQRSTU',
  status: 'CONFIRMED',
  seats: 2,
  customer: ana,
  date: '2026-12-14',
  departureTime: '03:00:00',
  route: 'Rojas a Capital',
  offeringName: 'Puerta a puerta',
  originAddress: 'San Martín 123',
  destinationAddress: 'Belgrano 456',
  flightCode: 'AR1234',
  appliedPrice: 30000,
  paymentDueAt: null,
  paymentMethod: null,
  payment: { status: 'APPROVED', online: true, refundable: false },
}
const trip: AdminExclusiveTrip = {
  customer: ana,
  offeringName: 'Viaje exclusivo',
  paymentDueAt: null,
  paymentMethod: null,
  trip: tripFixture({ agreedTime: '09:00:00', flightCode: 'AR1234' }),
  payment: null,
}
const parcel: AdminParcel = {
  customer: ana,
  offeringName: 'Paquetería',
  parcel: parcelFixture({
    status: 'CONFIRMED',
    quotedPrice: 8000,
    cashEnvelope: true,
    declaredAmount: 51234,
  }),
}

const PRIVATE = [
  ana.phone,
  ana.email,
  'AR1234',
  '51234',
  ...[booking.originAddress, booking.destinationAddress],
  ...[trip.trip.originAddress, trip.trip.destinationAddress],
  ...[parcel.parcel.originAddress, parcel.parcel.destinationAddress, parcel.parcel.description],
  ...[parcel.parcel.senderPhone, parcel.parcel.recipientName, parcel.parcel.recipientPhone],
]

const DAY = '/admin/puerta-a-puerta?fecha=2026-12-14&estado=todos'

function dayBookings(current: () => readonly DoorToDoorBooking[]) {
  return http.get(`${API}/admin/door-to-door-bookings`, () => HttpResponse.json(current()))
}

async function openReceipt(path: string) {
  const user = userEvent.setup()
  renderApp(path)
  await user.click(await screen.findByRole('button', { name: 'Ver comprobante' }))
  return { user, dialog: await screen.findByRole('dialog', { name: 'Comprobante de reserva' }) }
}

async function whatsappOf(dialog: HTMLElement) {
  const link = await within(dialog).findByRole('link', { name: 'Escribirle por WhatsApp' })
  return new URL(link.getAttribute('href')!)
}

beforeEach(() => {
  freezeToday()
  vi.mocked(renderReceipt)
    .mockReset()
    .mockResolvedValue(new File(['png'], 'receipt.png', { type: 'image/png' }))
  URL.createObjectURL = vi.fn(() => 'blob:receipt')
  URL.revokeObjectURL = vi.fn()
  server.use(...emptyDoorToDoor, loggedInAs(admin), csrfHandler, publicCompany)
})

describe('what a receipt takes from the panel', () => {
  it.each([
    [
      'puerta a puerta',
      doorToDoorReceipt(booking),
      { service: 'Puerta a puerta', date: '2026-12-14', price: 30000, payment: 'APPROVED' },
    ],
    [
      'exclusivo',
      exclusiveTripReceipt(trip),
      { service: 'Viaje exclusivo', time: '09:00:00', price: 90000, payment: null },
    ],
    ['paquete', parcelReceipt(parcel), { service: 'Paquetería', price: 8000, payment: 'COMPANY' }],
  ])('%s, without private data', (_name, taken, expected) => {
    expect(taken).toMatchObject(expected)
    for (const secret of PRIVATE) expect(JSON.stringify(taken)).not.toContain(secret)
  })
})

describe('the receipt in the panel', () => {
  it('opens it for a door to door booking and writes to its customer', async () => {
    server.use(dayBookings(() => [booking]))
    const { dialog } = await openReceipt(DAY)

    expect(await within(dialog).findByRole('img')).toHaveAccessibleName(
      /55PQ RSTU.*Titular: Ana P\..*Pago: Pagado/,
    )
    const url = await whatsappOf(dialog)
    expect(url.origin + url.pathname).toBe('https://wa.me/5492474111222')
    expect(url.searchParams.get('text')).toContain('Reserva 55PQ RSTU')
    for (const secret of PRIVATE) expect(url.searchParams.get('text')).not.toContain(secret)
    expect(within(dialog).getByText(/abre el chat del cliente/)).toBeInTheDocument()
    expect(within(dialog).queryByText(/enviad/i)).not.toBeInTheDocument()
  })

  it('opens it for an exclusive trip', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([trip])),
      http.get(`${API}/admin/exclusive-trips/${trip.trip.id}`, () => HttpResponse.json(trip)),
    )
    const { dialog } = await openReceipt('/admin/exclusivos?estado=todos')

    expect(await within(dialog).findByRole('img')).toHaveAccessibleName(
      /Servicio: Viaje exclusivo.*Pago: Sin pago registrado/,
    )
  })

  it.each([
    ['the card', false],
    ['the table', true],
  ])('opens it for a parcel, from %s', async (_name, isWide) => {
    if (isWide) showWideScreen()
    server.use(
      parcelSearch(() => [parcel]),
      http.get(`${API}/admin/parcels/${parcel.parcel.id}`, () => HttpResponse.json(parcel)),
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes?estado=CONFIRMED')
    if (isWide) {
      await user.click(await screen.findByRole('button', { name: 'Detalle de Ana Pérez' }))
    }
    await user.click(await screen.findByRole('button', { name: 'Ver comprobante' }))

    expect(await screen.findByRole('img', { name: /Servicio: Paquetería/ })).toHaveAccessibleName(
      /Pago: A coordinar con la empresa/,
    )
  })

  it('lets choose the chat when the phone has no WhatsApp we can open', async () => {
    server.use(dayBookings(() => [{ ...booking, customer: { ...ana, phone: '+598 99 123456' } }]))
    const { dialog } = await openReceipt(DAY)

    const url = await whatsappOf(dialog)
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(within(dialog).getByText(/elegí el chat en WhatsApp/)).toBeInTheDocument()
  })

  it('says so when it was cancelled meanwhile, and the list catches up on closing', async () => {
    let current = booking
    server.use(dayBookings(() => [current]))
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')
    const button = await screen.findByRole('button', { name: 'Ver comprobante' })

    current = { ...booking, status: 'CANCELLED' }
    await user.click(button)

    const dialog = await screen.findByRole('dialog', { name: 'Comprobante de reserva' })
    expect(await within(dialog).findByText(/ya no tiene comprobante/)).toBeInTheDocument()
    expect(renderReceipt).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByRole('article')).not.toBeInTheDocument())
  })

  it('shows why the backend did not answer with the booking', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([trip])),
      http.get(`${API}/admin/exclusive-trips/${trip.trip.id}`, () =>
        problem(404, 'No encontramos ese viaje.'),
      ),
    )
    const { dialog } = await openReceipt('/admin/exclusivos?estado=todos')

    expect(await within(dialog).findByText('No encontramos ese viaje.')).toBeInTheDocument()
  })

  it('is only offered while the booking stands', async () => {
    const statuses: BookingStatus[] = ['PENDING_PAYMENT', 'CANCELLED', 'EXPIRED', 'COMPLETED']
    server.use(
      dayBookings(() =>
        statuses.map((status, index) => ({ ...booking, bookingId: index + 1, status })),
      ),
    )
    renderApp(DAY)

    expect(await screen.findAllByRole('article')).toHaveLength(4)
    expect(screen.getAllByRole('button', { name: 'Ver comprobante' })).toHaveLength(1)
  })
})
