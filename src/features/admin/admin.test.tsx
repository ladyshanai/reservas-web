import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, admin, csrfHandler, emptyAgenda, loggedInAs, problem } from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'
import type { AdminExclusiveTrip, AdminParcel, Agenda, AgendaSlot } from './types'

const ana = { id: 2, name: 'Ana Pérez', phone: '2474 111222' }

function parcel(overrides: Partial<Parcel> = {}): AdminParcel {
  return {
    customer: ana,
    parcel: {
      id: 7,
      bookingId: 70,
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
    passengers: [
      {
        bookingId: 1,
        status: 'CONFIRMED',
        seats: 2,
        customer: ana,
        originAddress: 'San Martín 123',
        destinationAddress: 'Aeroparque',
        flightCode: null,
      },
    ],
    parcels: [],
    parcelsClosed: false,
    ...overrides,
  }
}

const asAdmin = [loggedInAs(admin), csrfHandler]

describe('admin agenda', () => {
  it('shows the day in the URL with its passengers and moves to the next day', async () => {
    const requestedDates: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/agenda`, ({ request }) => {
        const date = new URL(request.url).searchParams.get('date')
        requestedDates.push(date)
        const agenda: Agenda = {
          date: date ?? '',
          slots: date === '2026-12-14' ? [agendaSlot()] : [],
          exclusiveTrips: [],
        }
        return HttpResponse.json(agenda)
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-14')

    expect(
      await screen.findByRole('heading', { name: /agenda del lunes 14 de diciembre/i }),
    ).toBeInTheDocument()
    const departure = await screen.findByRole('region', { name: '03:00 · Rojas a Capital' })
    expect(within(departure).getByText('2 de 4 lugares')).toBeInTheDocument()
    expect(within(departure).getByRole('link', { name: '2474 111222' })).toHaveAttribute(
      'href',
      'tel:2474111222',
    )

    await user.click(screen.getByRole('button', { name: 'Día siguiente' }))

    expect(await screen.findByText('No hay salidas ni viajes este día.')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?fecha=2026-12-15')
    expect(requestedDates).toEqual(['2026-12-14', '2026-12-15'])
  })

  it('stops and resumes taking parcels on a departure', async () => {
    let closed = false
    const calls: string[] = []
    server.use(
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
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14')

    await user.click(await screen.findByRole('button', { name: 'No recibir más paquetes' }))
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
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: [
            cancelled
              ? agendaSlot({
                  slot: { ...agendaSlot().slot, status: 'CANCELLED', bookedSeats: 0 },
                  passengers: [],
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
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14')

    await user.click(await screen.findByRole('button', { name: 'Cancelar salida' }))
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar salida' }))

    expect(await screen.findByText(/Avisales a estos clientes/)).toBeInTheDocument()
    expect(screen.getByText('Cancelada')).toBeInTheDocument()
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
    expect(within(card).getByRole('link', { name: 'Foto 1 del paquete' })).toHaveAttribute(
      'href',
      '/api/v1/parcels/7/photos/3',
    )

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
  it('quotes with the requested time pre-filled and an agreed time', async () => {
    let quoteBody: unknown
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([trip()])),
      http.put(`${API}/admin/exclusive-trips/5/quote`, async ({ request }) => {
        quoteBody = await request.json()
        return HttpResponse.json(
          trip({ status: 'QUOTED', agreedTime: '09:00:00', quotedPrice: 90000 }),
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    const card = await screen.findByRole('article', { name: 'Viaje exclusivo de Ana Pérez' })
    const time = within(card).getByLabelText('Hora acordada')
    expect(time).toHaveValue('08:30')

    await user.type(within(card).getByLabelText('Precio'), '90000')
    await user.clear(time)
    await user.type(time, '09:00')
    await user.click(within(card).getByRole('button', { name: 'Enviar cotización' }))

    await waitFor(() => expect(quoteBody).toEqual({ price: 90000, agreedTime: '09:00' }))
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
      emptyAgenda,
      http.get(`${API}/admin/parcels`, () => HttpResponse.json([])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const nav = await screen.findByRole('navigation', { name: 'Panel de administración' })
    expect(within(nav).getByRole('link', { name: 'Agenda' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(within(nav).getByRole('link', { name: 'Paquetes' }))

    expect(await screen.findByText('No hay paquetes.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/paquetes')
  })
})
