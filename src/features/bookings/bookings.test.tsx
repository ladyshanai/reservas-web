import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  csrfHandler,
  customer,
  loggedInAs,
  noQuotedRequests,
  problem,
} from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Offering, OfferingRate, Slot } from '../catalog'
import type { Booking } from './types'

const doorToDoor: Offering = {
  id: 1,
  code: 'DOOR_TO_DOOR',
  name: 'Puerta a puerta',
  pricingMode: 'FIXED',
}
const exclusive: Offering = {
  id: 3,
  code: 'EXCLUSIVE',
  name: 'Viaje exclusivo',
  pricingMode: 'QUOTED',
}

const mondaySlot: Slot = {
  id: 10,
  date: '2026-12-14',
  departureTime: '03:00:00',
  route: 'Rojas a Capital',
  freeSeats: 4,
}
const fridaySlot: Slot = {
  id: 11,
  date: '2026-12-18',
  departureTime: '16:00:00',
  route: 'Capital a Rojas',
  freeSeats: 2,
}
const rates: OfferingRate[] = [
  { amount: 15000, currency: 'ARS', validFrom: '2026-12-01' },
  { amount: 18000, currency: 'ARS', validFrom: '2026-12-16' },
]

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 100,
    offeringName: 'Puerta a puerta',
    date: '2026-12-14',
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    seats: 2,
    status: 'CONFIRMED',
    appliedPrice: 30000,
    ...overrides,
  }
}

/** Shared handlers. Put test-specific overrides BEFORE them in server.use: the first match wins. */
function bookingFlowHandlers(options: { slots?: Slot[]; rates?: OfferingRate[] } = {}) {
  return [
    loggedInAs(customer),
    csrfHandler,
    ...noQuotedRequests,
    http.get(`${API}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
    http.get(`${API}/offerings/1/slots`, () =>
      HttpResponse.json(options.slots ?? [mondaySlot, fridaySlot]),
    ),
    http.get(`${API}/offerings/1/rates`, () => HttpResponse.json(options.rates ?? rates)),
  ]
}

function moneyPattern(amount: string) {
  return new RegExp(`\\$\\s?${amount.replace('.', '\\.')}`)
}

describe('door-to-door booking', () => {
  it('shows departures grouped by day with the price in force on each date', async () => {
    server.use(...bookingFlowHandlers())

    renderApp('/reservar')

    const monday = await screen.findByRole('region', { name: 'lunes 14 de diciembre' })
    const mondayButton = within(monday).getByRole('button', { name: /03:00 · Rojas a Capital/ })
    expect(mondayButton).toHaveTextContent('4 lugares libres')
    expect(mondayButton).toHaveTextContent(moneyPattern('15.000'))

    const friday = screen.getByRole('region', { name: 'viernes 18 de diciembre' })
    expect(within(friday).getByRole('button')).toHaveTextContent(moneyPattern('18.000'))
    // Only fixed-price offerings are bookable here, and with one there is nothing to choose.
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })

  it('books a departure and shows the confirmation in "Mis reservas"', async () => {
    let sentBody: unknown
    server.use(
      ...bookingFlowHandlers(),
      http.post(`${API}/bookings`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(booking(), { status: 201 })
      }),
      http.get(`${API}/bookings`, () => HttpResponse.json([booking()])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    const seats = screen.getByLabelText('Lugares')
    await user.clear(seats)
    await user.type(seats, '2')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123, Rojas')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Aeroparque')
    await user.type(screen.getByLabelText('Código de vuelo (opcional)'), 'AR1234')

    expect(screen.getByText(/^Total:/)).toHaveTextContent(moneyPattern('30.000'))
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByText('¡Listo! Tu reserva quedó confirmada.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mis-reservas')
    expect(sentBody).toEqual({
      slotId: 10,
      seats: 2,
      originAddress: 'San Martín 123, Rojas',
      destinationAddress: 'Aeroparque',
      flightCode: 'AR1234',
    })
  })

  it('does not send an empty flight code', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      ...bookingFlowHandlers(),
      http.post(`${API}/bookings`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(booking(), { status: 201 })
      }),
      http.get(`${API}/bookings`, () => HttpResponse.json([booking()])),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    await screen.findByText('¡Listo! Tu reserva quedó confirmada.')
    expect(sentBody).not.toHaveProperty('flightCode')
  })

  it('does not allow more seats than the free ones', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /16:00 · Capital a Rojas/ }))
    const seats = screen.getByLabelText('Lugares')
    await user.clear(seats)
    await user.type(seats, '3')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByLabelText('Lugares')).toHaveAccessibleDescription(
      /Podés reservar hasta 2 lugares/,
    )
  })

  it('shows the backend error and reloads the departures when the booking fails', async () => {
    let slotRequests = 0
    server.use(
      http.get(`${API}/offerings/1/slots`, () => {
        slotRequests += 1
        return HttpResponse.json([mondaySlot, fridaySlot])
      }),
      http.post(`${API}/bookings`, () =>
        problem(422, 'No hay lugares suficientes en esta salida.'),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await user.click(screen.getByRole('button', { name: 'Confirmar reserva' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No hay lugares suficientes en esta salida.',
    )
    await waitFor(() => expect(slotRequests).toBe(2))
  })

  it('does not offer booking when the date has no price yet', async () => {
    server.use(...bookingFlowHandlers({ rates: [] }))
    const user = userEvent.setup()
    renderApp('/reservar')

    const slot = await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ })
    expect(slot).toHaveTextContent('Sin precio cargado')
    await user.click(slot)

    expect(screen.getByText(/Todavía no hay precio cargado para esta fecha/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar reserva' })).not.toBeInTheDocument()
  })

  it('lets the customer choose when there are several fixed-price offerings', async () => {
    const shuttle: Offering = { id: 2, code: 'SHUTTLE', name: 'Combi', pricingMode: 'FIXED' }
    server.use(
      http.get(`${API}/offerings`, () => HttpResponse.json([doorToDoor, shuttle, exclusive])),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: 'Puerta a puerta' }))

    expect(
      await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })
})

describe('my bookings', () => {
  it('lists the bookings and cancels one after confirming', async () => {
    let cancelBody: unknown
    let cancelled = false
    server.use(
      loggedInAs(customer),
      csrfHandler,
      ...noQuotedRequests,
      http.get(`${API}/bookings`, () =>
        HttpResponse.json([
          booking({ status: cancelled ? 'CANCELLED' : 'CONFIRMED' }),
          booking({ id: 101, date: '2026-12-01', status: 'COMPLETED' }),
        ]),
      ),
      http.patch(`${API}/bookings/100`, async ({ request }) => {
        cancelBody = await request.json()
        cancelled = true
        return HttpResponse.json(booking({ status: 'CANCELLED' }))
      }),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    const active = await screen.findByRole('article', {
      name: 'Puerta a puerta, lunes 14 de diciembre',
    })
    const done = screen.getByRole('article', { name: 'Puerta a puerta, martes 1 de diciembre' })
    expect(within(done).getByText('Completada')).toBeInTheDocument()
    expect(within(done).queryByRole('button')).not.toBeInTheDocument()
    expect(within(active).getByText(/2 lugares/)).toHaveTextContent(moneyPattern('30.000'))

    await user.click(within(active).getByRole('button', { name: 'Cancelar reserva' }))
    await user.click(within(active).getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(within(active).getByText('Cancelada')).toBeInTheDocument())
    expect(cancelBody).toEqual({ status: 'CANCELLED' })
  })

  it('keeps the booking when the customer changes their mind', async () => {
    server.use(
      loggedInAs(customer),
      ...noQuotedRequests,
      http.get(`${API}/bookings`, () => HttpResponse.json([booking()])),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    await user.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    await user.click(screen.getByRole('button', { name: 'No' }))

    expect(screen.getByRole('button', { name: 'Cancelar reserva' })).toBeInTheDocument()
  })

  it('invites to book when there are no bookings', async () => {
    server.use(
      loggedInAs(customer),
      ...noQuotedRequests,
      http.get(`${API}/bookings`, () => HttpResponse.json([])),
    )

    renderApp('/mis-reservas')

    expect(await screen.findByRole('link', { name: 'Reservá un viaje' })).toHaveAttribute(
      'href',
      '/reservar',
    )
  })
})
