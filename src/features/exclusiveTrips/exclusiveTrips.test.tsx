import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, csrfHandler, customer, loggedInAs, noParcels, problem } from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { AvailableDay, ExclusiveTrip } from './types'

const days: AvailableDay[] = [
  { date: '2026-12-15', maxPassengers: 4 },
  { date: '2026-12-17', maxPassengers: 4 },
  { date: '2027-01-02', maxPassengers: 4 },
]

function trip(overrides: Partial<ExclusiveTrip> = {}): ExclusiveTrip {
  return {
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
    flightCode: null,
    quotedPrice: null,
    ...overrides,
  }
}

/** Customer whose only bookings are the given exclusive trips; overrides go BEFORE these. */
function myBookingsHandlers(trips: () => ExclusiveTrip[]) {
  return [
    loggedInAs(customer),
    csrfHandler,
    noParcels,
    http.get(`${API}/exclusive-trips`, () => HttpResponse.json(trips())),
    http.get(`${API}/bookings`, () =>
      HttpResponse.json(
        trips().map((item) => ({
          id: item.bookingId,
          offeringName: 'Viaje exclusivo',
          date: item.date,
          departureTime: null,
          route: null,
          seats: 0,
          status: item.status,
          appliedPrice: item.quotedPrice,
        })),
      ),
    ),
  ]
}

async function fillTripForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Horario deseado'), '08:30')
  await user.clear(screen.getByLabelText('Pasajeros'))
  await user.type(screen.getByLabelText('Pasajeros'), '2')
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Ezeiza')
}

describe('exclusive trip request', () => {
  it('shows only the available days, grouped by month', async () => {
    server.use(
      http.get(`${API}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
      ...myBookingsHandlers(() => []),
    )
    renderApp('/viaje-exclusivo')

    const december = await screen.findByRole('region', { name: /diciembre de 2026/i })
    expect(within(december).getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('region', { name: /enero de 2027/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /martes 15 de diciembre/i })).toBeInTheDocument()
  })

  it('requests a quote for a day and lands on "Mis reservas"', async () => {
    let sentBody: unknown
    let created = false
    server.use(
      http.get(`${API}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
      http.post(`${API}/exclusive-trips`, async ({ request }) => {
        sentBody = await request.json()
        created = true
        return HttpResponse.json(trip(), { status: 201 })
      }),
      ...myBookingsHandlers(() => (created ? [trip()] : [])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByText(/Pedido enviado/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mis-reservas')
    expect(sentBody).toEqual({
      date: '2026-12-15',
      direction: 'OUTBOUND',
      requestedTime: '08:30',
      passengers: 2,
      originAddress: 'San Martín 123',
      destinationAddress: 'Ezeiza',
    })
    // Shown once, in its own section, not again among the regular trips.
    expect(await screen.findAllByRole('article')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Viajes exclusivos' })).toBeInTheDocument()
  })

  it('limits the passengers to the maximum of the day', async () => {
    server.use(
      http.get(`${API}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
      ...myBookingsHandlers(() => []),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    await fillTripForm(user)
    await user.clear(screen.getByLabelText('Pasajeros'))
    await user.type(screen.getByLabelText('Pasajeros'), '5')
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByText('Pueden viajar hasta 4 pasajeros')).toBeInTheDocument()
  })

  it('shows the backend error when the day was taken meanwhile', async () => {
    server.use(
      http.get(`${API}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
      http.post(`${API}/exclusive-trips`, () =>
        problem(409, 'Ese día ya tiene un viaje exclusivo confirmado.'),
      ),
      ...myBookingsHandlers(() => []),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ese día ya tiene un viaje exclusivo confirmado.',
    )
  })
})

describe('my exclusive trips', () => {
  it('shows the quote with the time proposed by the company and accepts it', async () => {
    let current = trip({ status: 'QUOTED', agreedTime: '09:00:00', quotedPrice: 90000 })
    let sentBody: unknown
    server.use(
      http.patch(`${API}/exclusive-trips/5`, async ({ request }) => {
        sentBody = await request.json()
        current = { ...current, status: 'CONFIRMED' }
        return HttpResponse.json(current)
      }),
      ...myBookingsHandlers(() => [current]),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    const card = await screen.findByRole('article', { name: /Viaje exclusivo/ })
    expect(within(card).getByText(/propone salir a las 09:00/)).toBeInTheDocument()
    expect(within(card).getByText(/\$\s?90\.000/)).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Aceptar precio' }))

    await waitFor(() => expect(within(card).getByText('Confirmada')).toBeInTheDocument())
    expect(sentBody).toEqual({ status: 'CONFIRMED' })
  })

  it('cancels a pending request after asking for confirmation', async () => {
    let current = trip()
    server.use(
      http.patch(`${API}/exclusive-trips/5`, () => {
        current = { ...current, status: 'CANCELLED' }
        return HttpResponse.json(current)
      }),
      ...myBookingsHandlers(() => [current]),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    const card = await screen.findByRole('article', { name: /Viaje exclusivo/ })
    expect(within(card).queryByRole('button', { name: 'Aceptar precio' })).not.toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Cancelar viaje' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(within(card).getByText('Cancelada')).toBeInTheDocument())
  })
})
