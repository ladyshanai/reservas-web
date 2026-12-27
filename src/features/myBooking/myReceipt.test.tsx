import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { csrfHandler, problem, publicCompany } from '../../test/handlers'
import {
  bookingSummary,
  CODE,
  customerParcel,
  customerTrip,
  PHONE,
  PUBLIC,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import { renderReceipt } from '../receipts/image/renderReceipt'
import { receiptBookingOf } from './receiptBooking'
import type { CustomerBooking } from './types'

// jsdom has no canvas: the drawing itself is checked in a real browser.
vi.mock('../receipts/image/renderReceipt', () => ({ renderReceipt: vi.fn() }))

const paid: CustomerBooking = {
  kind: 'DOOR_TO_DOOR',
  booking: bookingSummary({ appliedPrice: 30000 }),
  transfer: {
    originAddress: 'San Martín 123',
    destinationAddress: 'Belgrano 456',
    flightCode: 'AR1234',
  },
  parcel: null,
  exclusiveTrip: null,
  paymentStatus: 'APPROVED',
  paymentOptions: null,
  cancellation: null,
}
const parcel: CustomerBooking = {
  ...paid,
  kind: 'PARCEL',
  booking: bookingSummary({ offeringName: 'Paquetería', seats: 0, appliedPrice: 5000 }),
  transfer: null,
  parcel: customerParcel({ status: 'CONFIRMED', quotedPrice: 5000 }),
  paymentStatus: null,
  paymentOptions: null,
  cancellation: null,
}
const trip: CustomerBooking = {
  ...paid,
  kind: 'EXCLUSIVE_TRIP',
  booking: bookingSummary({ offeringName: 'Viaje exclusivo', departureTime: null, route: null }),
  transfer: null,
  exclusiveTrip: customerTrip({ status: 'CONFIRMED' }),
}

const FILE = new File(['png'], 'Reserva-CS-33YMZCEX.png', { type: 'image/png' })

function opens(current: () => CustomerBooking) {
  return http.get(`${PUBLIC}/bookings/${CODE}`, () => HttpResponse.json(current()))
}

async function openReceipt() {
  const user = userEvent.setup()
  renderApp(`/mi-reserva#codigo=${CODE}`)
  await user.click(await screen.findByRole('button', { name: 'Ver comprobante' }))
  return { user, dialog: await screen.findByRole('dialog', { name: 'Comprobante de reserva' }) }
}

beforeEach(() => {
  vi.mocked(renderReceipt).mockReset().mockResolvedValue(FILE)
  URL.createObjectURL = vi.fn(() => 'blob:receipt')
  URL.revokeObjectURL = vi.fn()
  server.use(
    csrfHandler,
    publicCompany,
    http.get(`${PUBLIC}/bookings`, () => HttpResponse.json([])),
  )
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'canShare')
  Reflect.deleteProperty(navigator, 'share')
})

describe('what a receipt takes from each service', () => {
  it.each([
    ['puerta a puerta', paid, { route: 'Rojas a Capital', time: '03:00:00', payment: 'APPROVED' }],
    ['paquete', parcel, { payment: 'COMPANY', quantity: { label: 'Tamaño', value: 'Mediano' } }],
    ['exclusivo', trip, { time: trip.exclusiveTrip?.requestedTime, payment: 'APPROVED' }],
  ])('%s, without private data', (_name, found, expected) => {
    const taken = receiptBookingOf(found)

    expect(taken).toMatchObject(expected)
    const secrets = [
      PHONE,
      ...['San Martín', 'Belgrano', 'AR1234'],
      ...(found.parcel
        ? [
            found.parcel.description,
            found.parcel.recipientName,
            found.parcel.recipientPhone,
            found.parcel.originAddress,
          ]
        : []),
      ...(found.exclusiveTrip
        ? [found.exclusiveTrip.originAddress, found.exclusiveTrip.destinationAddress]
        : []),
    ]
    for (const secret of secrets) {
      expect(JSON.stringify(taken)).not.toContain(secret)
    }
  })
})

describe('the receipt in Mis reservas', () => {
  it('shows it and offers to download it, send it by WhatsApp and copy the data', async () => {
    server.use(opens(() => paid))
    const { user, dialog } = await openReceipt()

    expect(await within(dialog).findByRole('img')).toHaveAccessibleName(
      /33YM ZCEX de CS viajes y comisiones.*Pago: Pagado/,
    )
    const download = within(dialog).getByRole('link', { name: 'Guardar comprobante' })
    expect(download).toHaveAttribute('download', 'Reserva-CS-33YMZCEX.png')
    expect(download).toHaveAttribute('href', 'blob:receipt')

    const whatsapp = within(dialog).getByRole('link', { name: 'Escribir por WhatsApp' })
    const url = new URL(whatsapp.getAttribute('href')!)
    expect(url.origin + url.pathname).toBe('https://wa.me/')
    expect(url.searchParams.get('text')).toContain('33YM ZCEX')
    expect(within(dialog).getByText(/la imagen la adjuntás vos/)).toBeInTheDocument()

    // This browser cannot share files.
    expect(within(dialog).queryByRole('button', { name: 'Compartir' })).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Copiar datos' }))
    expect(await within(dialog).findByText('Datos copiados.')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toContain('Reserva 33YM ZCEX')
  })

  it('shares the image where the device can, and closing the menu is not an error', async () => {
    server.use(opens(() => paid))
    const share = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('closed', 'AbortError'))
      .mockRejectedValueOnce(new DOMException('refused', 'NotAllowedError'))
    Object.assign(navigator, { canShare: () => true, share })
    const { user, dialog } = await openReceipt()
    const button = await within(dialog).findByRole('button', { name: 'Compartir' })

    await user.click(button)
    expect(share).toHaveBeenCalledWith({
      files: [FILE],
      text: expect.stringContaining('33YM ZCEX'),
    })
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/envia|compartid/i)).not.toBeInTheDocument()

    await user.click(button)
    expect(await within(dialog).findByText(/No pudimos abrir el menú/)).toBeInTheDocument()
  })

  it('asks the backend again when it opens: a booking cancelled meanwhile has no receipt', async () => {
    let current = paid
    server.use(opens(() => current))
    const user = userEvent.setup()
    renderApp(`/mi-reserva#codigo=${CODE}`)
    const button = await screen.findByRole('button', { name: 'Ver comprobante' })

    current = { ...paid, booking: { ...paid.booking, status: 'CANCELLED' } }
    await user.click(button)

    await waitFor(() => expect(screen.getByText('Cancelada')).toBeInTheDocument())
    expect(screen.queryByRole('link', { name: 'Guardar comprobante' })).not.toBeInTheDocument()
    expect(renderReceipt).not.toHaveBeenCalled()
  })

  it.each(['PENDING_PAYMENT', 'CANCELLED', 'EXPIRED'] as const)(
    'is not offered while the booking is %s',
    async (status) => {
      server.use(opens(() => ({ ...paid, booking: { ...paid.booking, status } })))
      renderApp(`/mi-reserva#codigo=${CODE}`)

      await screen.findByRole('article', { name: 'Puerta a puerta' })
      expect(screen.queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument()
    },
  )

  it('is not offered to who only has the code', async () => {
    server.use(
      http.get(`${PUBLIC}/bookings/${CODE}`, () => problem(404, 'No encontramos esa reserva.')),
      http.post(`${PUBLIC}/booking-lookups`, () =>
        HttpResponse.json({
          code: CODE,
          offeringName: 'Puerta a puerta',
          date: '2026-12-14',
          status: 'CONFIRMED',
        }),
      ),
    )
    renderApp(`/mi-reserva#codigo=${CODE}`)

    expect(await screen.findByText('Confirmada')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument()
  })

  it('says so when the image cannot be made, and lets try again', async () => {
    server.use(opens(() => paid))
    vi.mocked(renderReceipt).mockRejectedValueOnce(new Error('no canvas'))
    const { user, dialog } = await openReceipt()

    expect(await within(dialog).findByText(/No pudimos crear la imagen/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Probar de nuevo' }))
    expect(await within(dialog).findByRole('img')).toBeInTheDocument()
  })
})
