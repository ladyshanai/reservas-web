import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import { created, fillCustomer, PENDING_PAYMENT, PUBLIC, SENT_CUSTOMER } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Offering, OfferingRate, Slot } from '../catalog'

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
  pricingMode: 'FIXED',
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
  { variant: 'STANDARD', amount: 15000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', amount: 18000, currency: 'ARS', validFrom: '2026-12-16' },
]

/** Shared handlers. Put test-specific overrides BEFORE them in server.use: the first match wins. */
function bookingFlowHandlers(options: { slots?: Slot[]; rates?: OfferingRate[] } = {}) {
  return [
    csrfHandler,
    http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
    http.get(`${PUBLIC}/offerings/1/slots`, () =>
      HttpResponse.json(options.slots ?? [mondaySlot, fridaySlot]),
    ),
    http.get(`${PUBLIC}/offerings/1/rates`, () => HttpResponse.json(options.rates ?? rates)),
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

  it('books a departure without an account and shows the booking code', async () => {
    let sentBody: unknown
    server.use(
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(created('DOOR_TO_DOOR', PENDING_PAYMENT), { status: 201 })
      }),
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
    await fillCustomer(user, 'ana@example.com')

    expect(screen.getByText(/^Total:/)).toHaveTextContent(moneyPattern('30.000'))
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(
      screen.getByText('Te guardamos el lugar. Pagá para confirmar la reserva.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Falta pagar \$\s?30\.000/)).toBeInTheDocument()
    expect(screen.getByText(/Te guardamos el lugar hasta las \d\d:\d\d/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pagar con Mercado Pago' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(sentBody).toEqual({
      slotId: 10,
      seats: 2,
      originAddress: 'San Martín 123, Rojas',
      destinationAddress: 'Aeroparque',
      flightCode: 'AR1234',
      customer: { ...SENT_CUSTOMER, email: 'ana@example.com' },
    })
  })

  it('does not send an empty flight code or email', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(created('DOOR_TO_DOOR'), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody).not.toHaveProperty('flightCode')
    expect(sentBody.customer).toEqual(SENT_CUSTOMER)
  })

  it('does not allow more seats than the free ones', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /16:00 · Capital a Rojas/ }))
    const seats = screen.getByLabelText('Lugares')
    await user.clear(seats)
    await user.type(seats, '3')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Lugares')).toHaveAccessibleDescription(
      /Podés reservar hasta 2 lugares/,
    )
  })

  it('shows the backend error and reloads the departures when the booking fails', async () => {
    let slotRequests = 0
    server.use(
      http.get(`${PUBLIC}/offerings/1/slots`, () => {
        slotRequests += 1
        return HttpResponse.json([mondaySlot, fridaySlot])
      }),
      http.post(`${PUBLIC}/bookings`, () =>
        problem(422, 'No hay lugares suficientes en esta salida.'),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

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
    expect(screen.queryByRole('button', { name: 'Reservar y pagar' })).not.toBeInTheDocument()
  })

  it('only offers door to door: the fixed-price exclusive trip has its own page', async () => {
    server.use(
      http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
      ...bookingFlowHandlers(),
    )
    renderApp('/reservar')

    expect(
      await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })
})

describe('customer data', () => {
  it('asks for the name and a valid phone, but not for an email', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Teléfono'), 'abc')
    await user.type(screen.getByLabelText('Email (opcional)'), 'no-es-un-email')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El teléfono no es válido')).toBeInTheDocument()
    expect(screen.getByText('El email no es válido')).toBeInTheDocument()
  })

  it('shows the backend field errors of the customer under each field', async () => {
    server.use(
      http.post(`${PUBLIC}/bookings`, () =>
        problem(400, 'Hay datos inválidos en el pedido.', {
          errors: { 'customer.phone': 'El teléfono no es válido' },
        }),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await waitFor(() =>
      expect(screen.getByLabelText('Teléfono')).toHaveAccessibleDescription(
        /El teléfono no es válido/,
      ),
    )
  })

  it('shows the message when the daily limit is reached', async () => {
    server.use(
      http.post(`${PUBLIC}/bookings`, () =>
        problem(429, 'Llegaste al límite de 4 reservas por día. Probá de nuevo mañana.'),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Llegaste al límite de 4 reservas')
  })
})
