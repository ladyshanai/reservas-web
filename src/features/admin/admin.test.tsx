import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  csrfHandler,
  noDoorToDoorBookings,
  loggedInAs,
  problem,
} from '../../test/handlers'
import { PUBLIC } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'
import type { AdminExclusiveTrip, AdminParcel, AgendaSlot, DoorToDoorBooking } from './types'

const ana = { name: 'Ana Pérez', phone: '2474 111222', email: null }

function parcel(overrides: Partial<Parcel> = {}): AdminParcel {
  return {
    customer: ana,
    parcel: {
      id: 7,
      bookingId: 70,
      bookingCode: '33YMZCEX',
      status: 'REQUESTED',
      type: 'SHIPMENT',
      date: '2026-12-14',
      departureTime: '03:00:00',
      route: 'Rojas a Capital',
      originAddress: 'San Martín 123',
      destinationAddress: 'Corrientes 456',
      description: 'Caja con ropa',
      size: 'MEDIUM',
      cashEnvelope: true,
      declaredAmount: 50000,
      senderName: 'Ana Pérez',
      senderPhone: '2474 111222',
      recipientName: 'Juan Gómez',
      recipientPhone: '11 5555 6666',
      quotedPrice: null,
      photoIds: [3],
      ...overrides,
    },
  }
}

function trip(overrides: Partial<ExclusiveTrip> = {}): AdminExclusiveTrip {
  return {
    customer: ana,
    trip: {
      id: 5,
      bookingId: 50,
      bookingCode: '44ABCDEF',
      status: 'REQUESTED',
      date: '2026-12-15',
      requestedTime: '08:30:00',
      agreedTime: null,
      direction: 'OUTBOUND',
      originAddress: 'San Martín 123',
      destinationAddress: 'Ezeiza',
      passengers: 2,
      flightCode: 'AR1234',
      quotedPrice: null,
      ...overrides,
    },
  }
}

function agendaSlot(overrides: Partial<AgendaSlot> = {}): AgendaSlot {
  return {
    slot: {
      id: 10,
      date: '2026-12-14',
      departureTime: '03:00:00',
      route: 'Rojas a Capital',
      capacity: 4,
      bookedSeats: 2,
      status: 'ACTIVE',
    },
    offeringName: 'Puerta a puerta',
    parcelsClosed: false,
    ...overrides,
  }
}

function doorToDoorBooking(overrides: Partial<DoorToDoorBooking> = {}): DoorToDoorBooking {
  return {
    bookingId: 1,
    bookingCode: '55PQRSTU',
    status: 'CONFIRMED',
    seats: 2,
    customer: { ...ana, email: 'ana@example.com' },
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    offeringName: 'Puerta a puerta',
    originAddress: 'San Martín 123',
    destinationAddress: 'Aeroparque',
    flightCode: 'AR1234',
    ...overrides,
  }
}

const parcelOffering = { id: 2, code: 'PARCEL', name: 'Paquetería', pricingMode: 'QUOTED' }

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([parcelOffering])),
  http.get(`${PUBLIC}/offerings/2/rates`, () =>
    HttpResponse.json([
      { variant: 'MEDIUM', amount: 6000, currency: 'ARS', validFrom: '2026-12-01' },
      { variant: 'SMALL', amount: 3000, currency: 'ARS', validFrom: '2026-12-01' },
    ]),
  ),
]

describe('admin door to door', () => {
  it('shows the confirmed bookings of the day from the URL and changes day with the calendar', async () => {
    const requests: string[] = []
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, ({ request }) => {
        const params = new URL(request.url).searchParams
        requests.push(`${params.get('date')} ${params.get('status')}`)
        return HttpResponse.json(params.get('date') === '2026-12-14' ? [doorToDoorBooking()] : [])
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-14')

    expect(await screen.findByRole('heading', { name: 'Puerta a puerta', level: 1 })).toBeVisible()
    expect(screen.getByRole('button', { name: 'lunes 14 de diciembre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByLabelText('Estado')).toHaveValue('CONFIRMED')
    const booking = await screen.findByRole('article', {
      name: '03:00 · Rojas a Capital · Ana Pérez',
    })
    expect(within(booking).getByText('Confirmada')).toBeInTheDocument()
    expect(within(booking).getByRole('link', { name: '2474 111222' })).toHaveAttribute(
      'href',
      'tel:2474111222',
    )
    expect(within(booking).getByRole('link', { name: 'ana@example.com' })).toHaveAttribute(
      'href',
      'mailto:ana%40example.com',
    )
    expect(within(booking).getByText('55PQ RSTU')).toBeInTheDocument()
    expect(within(booking).getByText(/San Martín 123 → Aeroparque · Vuelo AR1234/)).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'martes 15 de diciembre' }))

    expect(await screen.findByText('No hay reservas con este estado este día.')).toBeVisible()
    expect(router.state.location.search).toBe('?fecha=2026-12-15&estado=CONFIRMED')
    expect(requests).toEqual(['2026-12-14 CONFIRMED', '2026-12-15 CONFIRMED'])
  })

  it('filters by status and asks for every status with "Todos"', async () => {
    const statuses: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, ({ request }) => {
        const status = new URL(request.url).searchParams.get('status')
        statuses.push(status)
        return HttpResponse.json(
          status === 'CANCELLED' ? [doorToDoorBooking({ status: 'CANCELLED' })] : [],
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-14')

    await user.selectOptions(await screen.findByLabelText('Estado'), 'Cancelada')
    const booking = await screen.findByRole('article')
    expect(within(booking).getByText('Cancelada')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Estado'), 'Todos')
    await waitFor(() => expect(statuses).toEqual(['CONFIRMED', 'CANCELLED', null]))
    expect(router.state.location.search).toBe('?fecha=2026-12-14&estado=todos')
  })

  it('ignores an unknown status in the URL and moves through months', async () => {
    server.use(noDoorToDoorBookings, ...asAdmin)
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14&estado=<script>')

    expect(await screen.findByLabelText('Estado')).toHaveValue('CONFIRMED')
    expect(screen.getByText('diciembre de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(screen.getByText('enero de 2027')).toBeVisible()
    expect(screen.getByRole('button', { name: 'jueves 14 de enero' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('moves the day with the arrow keys', async () => {
    server.use(noDoorToDoorBookings, ...asAdmin)
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-31')

    await user.click(await screen.findByRole('button', { name: 'jueves 31 de diciembre' }))
    await user.keyboard('{ArrowRight}')

    expect(router.state.location.search).toBe('?fecha=2027-01-01&estado=CONFIRMED')
    expect(await screen.findByText('enero de 2027')).toBeVisible()
    expect(screen.getByRole('button', { name: 'viernes 1 de enero' })).toHaveFocus()
  })
})

describe('admin departures of the day', () => {
  async function openDepartures() {
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14')
    await user.click(await screen.findByRole('button', { name: 'Salidas del día' }))
    return {
      user,
      dialog: await screen.findByRole('dialog', { name: 'Salidas del lunes 14 de diciembre' }),
    }
  }

  it('opens in a modal with the departures of the chosen day and closes', async () => {
    const dates: (string | null)[] = []
    server.use(
      noDoorToDoorBookings,
      http.get(`${API}/admin/agenda`, ({ request }) => {
        const date = new URL(request.url).searchParams.get('date')
        dates.push(date)
        return HttpResponse.json({ date, slots: [agendaSlot()], exclusiveTrips: [] })
      }),
      ...asAdmin,
    )
    const { user, dialog } = await openDepartures()

    const departure = await within(dialog).findByRole('region', { name: '03:00 · Rojas a Capital' })
    expect(within(departure).getByText('2 de 4 lugares')).toBeInTheDocument()
    expect(dates).toEqual(['2026-12-14'])

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('stops and resumes taking parcels on a departure', async () => {
    let closed = false
    const calls: string[] = []
    server.use(
      noDoorToDoorBookings,
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: [agendaSlot({ parcelsClosed: closed })],
          exclusiveTrips: [],
        }),
      ),
      http.put(`${API}/admin/slots/10/parcel-closure`, () => {
        calls.push('PUT')
        closed = true
        return new HttpResponse(null, { status: 204 })
      }),
      http.delete(`${API}/admin/slots/10/parcel-closure`, () => {
        calls.push('DELETE')
        closed = false
        return new HttpResponse(null, { status: 204 })
      }),
      ...asAdmin,
    )
    const { user, dialog } = await openDepartures()

    await user.click(await within(dialog).findByRole('button', { name: 'No recibir más paquetes' }))
    expect(await screen.findByText('Esta salida no recibe más paquetes.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Volver a recibir paquetes' }))
    await waitFor(() =>
      expect(screen.queryByText('Esta salida no recibe más paquetes.')).not.toBeInTheDocument(),
    )
    expect(calls).toEqual(['PUT', 'DELETE'])
  })

  it('cancels a departure after confirming and lists the customers to call', async () => {
    let cancelled = false
    server.use(
      noDoorToDoorBookings,
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: [
            cancelled
              ? agendaSlot({
                  slot: { ...agendaSlot().slot, status: 'CANCELLED', bookedSeats: 0 },
                })
              : agendaSlot(),
          ],
          exclusiveTrips: [],
        }),
      ),
      http.patch(`${API}/admin/slots/10`, () => {
        cancelled = true
        return HttpResponse.json({
          slot: { ...agendaSlot().slot, status: 'CANCELLED' },
          affectedBookings: [
            {
              bookingId: 1,
              bookingCode: '55PQRSTU',
              offeringName: 'Puerta a puerta',
              seats: 2,
              status: 'CANCELLED',
              customerName: 'Ana Pérez',
              customerPhone: '2474 111222',
              date: '2026-12-14',
              departureTime: '03:00:00',
            },
          ],
        })
      }),
      ...asAdmin,
    )
    const { user, dialog } = await openDepartures()

    await user.click(await within(dialog).findByRole('button', { name: 'Cancelar salida' }))
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar salida' }))

    const notice = await screen.findByText(/Avisales a estos clientes/)
    expect(within(notice.parentElement!).getByText('55PQ RSTU')).toBeInTheDocument()
    expect(within(dialog).getByText('Cancelada')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar salida' })).not.toBeInTheDocument()
  })
})

describe('admin parcels', () => {
  it('lists the requests waiting for a quote and quotes one', async () => {
    let current = parcel()
    let quoteBody: unknown
    const requestedStatuses: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/parcels`, ({ request }) => {
        requestedStatuses.push(new URL(request.url).searchParams.get('status'))
        return HttpResponse.json([current])
      }),
      http.put(`${API}/admin/parcels/7/quote`, async ({ request }) => {
        quoteBody = await request.json()
        current = parcel({ status: 'QUOTED', quotedPrice: 8000.5 })
        return HttpResponse.json(current)
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes')

    const card = await screen.findByRole('article', { name: 'Envío de Ana Pérez' })
    expect(within(card).getByText(/Sobre con dinero/)).toBeInTheDocument()
    expect(within(card).getByText('33YM ZCEX')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Foto 1 del paquete' })).toHaveAttribute(
      'href',
      '/api/v1/admin/parcels/7/photos/3',
    )

    // Starts from the base price of its size (medium) and Carlos adjusts it.
    const price = await within(card).findByDisplayValue('6000')
    expect(within(card).getByText(/Precio base: \$\s?6\.000/)).toBeInTheDocument()
    await user.clear(price)
    await user.click(within(card).getByRole('button', { name: 'Enviar cotización' }))
    expect(await within(card).findByText(/Indicá un precio mayor a cero/)).toBeInTheDocument()

    await user.type(within(card).getByLabelText('Precio'), '8000,50')
    await user.click(within(card).getByRole('button', { name: 'Enviar cotización' }))

    await waitFor(() => expect(within(card).getByText('Cotizada')).toBeInTheDocument())
    expect(quoteBody).toEqual({ price: 8000.5 })
    expect(requestedStatuses[0]).toBe('REQUESTED')
  })

  it('marks a confirmed parcel as picked up and shows backend errors', async () => {
    server.use(
      http.get(`${API}/admin/parcels`, () =>
        HttpResponse.json([parcel({ status: 'CONFIRMED', quotedPrice: 8000 })]),
      ),
      http.patch(`${API}/admin/parcels/7`, () =>
        problem(422, 'Solo se puede retirar un pedido confirmado.'),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes')

    await user.selectOptions(await screen.findByLabelText('Estado'), 'Todos')
    await user.click(await screen.findByRole('button', { name: 'Marcar retirado' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Solo se puede retirar un pedido confirmado.',
    )
  })
})

describe('admin exclusive trips', () => {
  it('lists the confirmed trips by default with their fixed price, without quoting', async () => {
    const requestedStatuses: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/exclusive-trips`, ({ request }) => {
        requestedStatuses.push(new URL(request.url).searchParams.get('status'))
        return HttpResponse.json([trip({ status: 'CONFIRMED', quotedPrice: 90000 })])
      }),
      ...asAdmin,
    )
    renderApp('/admin/exclusivos')

    const card = await screen.findByRole('article', { name: 'Viaje exclusivo de Ana Pérez' })
    expect(within(card).getByText(/\$\s?90\.000/)).toBeInTheDocument()
    expect(within(card).queryByLabelText('Precio')).not.toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Cancelar viaje' })).toBeInTheDocument()
    expect(requestedStatuses[0]).toBe('CONFIRMED')
  })

  it('completes a confirmed trip', async () => {
    let statusBody: unknown
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([
          trip({ status: 'CONFIRMED', agreedTime: '09:00:00', quotedPrice: 90000 }),
        ]),
      ),
      http.patch(`${API}/admin/exclusive-trips/5`, async ({ request }) => {
        statusBody = await request.json()
        return HttpResponse.json(trip({ status: 'COMPLETED' }))
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    await user.selectOptions(await screen.findByLabelText('Estado'), 'Confirmada')
    await user.click(await screen.findByRole('button', { name: 'Marcar completado' }))

    await waitFor(() => expect(statusBody).toEqual({ status: 'COMPLETED' }))
  })
})

describe('admin navigation', () => {
  it('moves between the sections from the menu', async () => {
    server.use(
      noDoorToDoorBookings,
      http.get(`${API}/admin/parcels`, () => HttpResponse.json([])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const nav = await screen.findByRole('navigation', { name: 'Panel de administración' })
    expect(within(nav).getByRole('link', { name: 'Puerta a puerta' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(within(nav).getByRole('link', { name: 'Paquetes' }))

    expect(await screen.findByText('No hay paquetes.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/paquetes')
  })
})
