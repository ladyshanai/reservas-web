import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import { created, fillCustomer, PUBLIC, SENT_CUSTOMER } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Offering, OfferingRate } from '../catalog'
import type { AvailableDay } from './types'

const days: AvailableDay[] = [
  { date: '2026-12-15', maxPassengers: 4 },
  { date: '2026-12-17', maxPassengers: 4 },
  { date: '2027-01-02', maxPassengers: 4 },
]

const exclusive: Offering = {
  id: 3,
  code: 'EXCLUSIVE',
  name: 'Viaje exclusivo',
  pricingMode: 'FIXED',
}

const rates: OfferingRate[] = [
  { variant: 'STANDARD', amount: 90000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', amount: 100000, currency: 'ARS', validFrom: '2026-12-16' },
]

function catalog(tripRates: OfferingRate[] = rates) {
  return [
    http.get(`${PUBLIC}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
    http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([exclusive])),
    http.get(`${PUBLIC}/offerings/3/rates`, () => HttpResponse.json(tripRates)),
    csrfHandler,
  ]
}

async function fillTripForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Horario deseado'), '08:30')
  await user.clear(screen.getByLabelText('Pasajeros'))
  await user.type(screen.getByLabelText('Pasajeros'), '2')
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Ezeiza')
  await fillCustomer(user)
}

describe('exclusive trip request', () => {
  it('shows only the available days, grouped by month', async () => {
    server.use(...catalog())
    renderApp('/viaje-exclusivo')

    const december = await screen.findByRole('region', { name: /diciembre de 2026/i })
    expect(within(december).getAllByRole('button')).toHaveLength(2)
    expect(screen.getByRole('region', { name: /enero de 2027/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /martes 15 de diciembre/i })).toBeInTheDocument()
  })

  it('books a day at its fixed price and shows the booking code', async () => {
    let sentBody: unknown
    server.use(
      http.post(`${PUBLIC}/exclusive-trips`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(created('EXCLUSIVE_TRIP', { offeringName: 'Viaje exclusivo' }), {
          status: 201,
        })
      }),
      ...catalog(),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    expect(await screen.findByText(/Total: \$\s?90\.000 por el viaje/)).toBeInTheDocument()
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(
      screen.getByText('Te guardamos el día. Pagá para confirmar el viaje.'),
    ).toBeInTheDocument()
    expect(sentBody).toEqual({
      date: '2026-12-15',
      direction: 'OUTBOUND',
      requestedTime: '08:30',
      passengers: 2,
      originAddress: 'San Martín 123',
      destinationAddress: 'Ezeiza',
      customer: SENT_CUSTOMER,
    })
  })

  it('uses the price in force on the chosen day', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /jueves 17 de diciembre/i }))

    expect(await screen.findByText(/Total: \$\s?100\.000 por el viaje/)).toBeInTheDocument()
  })

  it('cannot be booked on a day without a price', async () => {
    server.use(...catalog([rates[1]]))
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))

    expect(await screen.findByText(/todavía no tiene precio/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reservar y pagar' })).toBeDisabled()
  })

  it('limits the passengers to the maximum of the day', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    await fillTripForm(user)
    await user.clear(screen.getByLabelText('Pasajeros'))
    await user.type(screen.getByLabelText('Pasajeros'), '5')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText('Pueden viajar hasta 4 pasajeros')).toBeInTheDocument()
  })

  it('shows the backend error when the day was taken meanwhile', async () => {
    server.use(
      http.get(`${PUBLIC}/exclusive-trips/available-days`, () => HttpResponse.json(days)),
      http.post(`${PUBLIC}/exclusive-trips`, () =>
        problem(409, 'Ese día ya tiene un viaje exclusivo confirmado.'),
      ),
      ...catalog(),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await user.click(await screen.findByRole('button', { name: /martes 15 de diciembre/i }))
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ese día ya tiene un viaje exclusivo confirmado.',
    )
  })
})
