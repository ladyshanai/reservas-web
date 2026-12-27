import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import {
  calendarDays,
  created,
  fillCustomer,
  freezeToday,
  openDay,
  PUBLIC,
  SENT_CUSTOMER,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Offering, OfferingRate } from '../catalog'
import type { AvailableDay, TripRoute } from './types'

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
  { variant: 'STANDARD', routeId: null, amount: 90000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', routeId: null, amount: 100000, currency: 'ARS', validFrom: '2026-12-16' },
]

/** Tuesday 15 and Thursday 17 are free; Saturday 19 already has a trip. */
const tripCalendar = http.get(`${PUBLIC}/exclusive-trips/calendar`, ({ request }) => {
  const month = new URL(request.url).searchParams.get('from')?.slice(0, 7)
  return HttpResponse.json(
    calendarDays(['2026-12-15', '2026-12-17', '2027-01-02'], ['2026-12-19']).filter(
      (day) => day.date.slice(0, 7) === month,
    ),
  )
})

const capitalRoutes: TripRoute[] = [
  { id: 21, name: 'Búsqueda en Capital' },
  { id: 20, name: 'Ida a Capital' },
]

function catalog(tripRates: OfferingRate[] = rates, routes: TripRoute[] = capitalRoutes) {
  return [
    http.get(`${PUBLIC}/exclusive-trips/routes`, () => HttpResponse.json(routes)),
    tripCalendar,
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
  beforeEach(freezeToday)

  it('shows free days in green and taken days in red, month by month', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    expect(
      await screen.findByRole('button', { name: 'martes 15 de diciembre, disponible' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'sábado 19 de diciembre, sin lugar' }),
    ).toHaveAttribute('aria-disabled', 'true')
    // Today and the past cannot be booked.
    expect(
      screen.getByRole('button', { name: 'jueves 10 de diciembre, sin servicio' }),
    ).toHaveAttribute('aria-current', 'date')
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(
      await screen.findByRole('button', { name: 'sábado 2 de enero, disponible' }),
    ).toBeInTheDocument()
  })

  it('moves through the days with the arrow keys without choosing them', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    const tuesday = await screen.findByRole('button', {
      name: 'martes 15 de diciembre, disponible',
    })
    tuesday.focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('button', { name: 'jueves 17 de diciembre, disponible' })).toHaveFocus()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Jueves 17 de diciembre')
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

    await openDay(user, 'martes 15 de diciembre')
    expect(await screen.findByText(/Total: \$\s?90\.000 por el viaje/)).toBeInTheDocument()
    await fillTripForm(user)
    await user.click(screen.getByRole('radio', { name: 'Ida a Capital' }))
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(
      screen.getByText('Te guardamos el día. Pagá para confirmar el viaje.'),
    ).toBeInTheDocument()
    expect(sentBody).toEqual({
      date: '2026-12-15',
      routeId: 20,
      requestedTime: '08:30',
      passengers: 2,
      originAddress: 'San Martín 123',
      destinationAddress: 'Ezeiza',
      paymentMethod: 'ONLINE',
      customer: SENT_CUSTOMER,
    })
  })

  it('shows the booking code although the day is no longer free and the calendar is slow', async () => {
    let isBooked = false
    server.use(
      http.post(`${PUBLIC}/exclusive-trips`, () => {
        isBooked = true
        return HttpResponse.json(created('EXCLUSIVE_TRIP', { offeringName: 'Viaje exclusivo' }), {
          status: 201,
        })
      }),
      http.get(`${PUBLIC}/exclusive-trips/available-days`, () =>
        HttpResponse.json(isBooked ? days.slice(1) : days),
      ),
      http.get(`${PUBLIC}/exclusive-trips/calendar`, async () => {
        if (isBooked) await delay(400)
        return HttpResponse.json(calendarDays(['2026-12-15', '2026-12-17'], []))
      }),
      ...catalog(),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')
    await screen.findByLabelText('Horario deseado')
    await fillTripForm(user)
    await user.click(screen.getByRole('radio', { name: 'Ida a Capital' }))
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
  })

  it('uses the price in force on the chosen day', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'jueves 17 de diciembre')

    expect(await screen.findByText(/Total: \$\s?100\.000 por el viaje/)).toBeInTheDocument()
  })

  it('shows the lowest price until the route is chosen, and asks for it', async () => {
    server.use(...catalog([...rates, { ...rates[0], routeId: 21, amount: 70000 }]))
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')
    expect(screen.getByText(/^Desde \$\s?70\.000 por el viaje/)).toBeInTheDocument()
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))
    expect(await screen.findByText('Elegí el recorrido')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Ida a Capital' }))
    expect(screen.getByText(/^Total: \$\s?90\.000 por el viaje/)).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Búsqueda en Capital' }))
    expect(screen.getByText(/^Total: \$\s?70\.000 por el viaje/)).toBeInTheDocument()
  })

  it('only asks for the addresses when the company has no routes to choose', async () => {
    let sentBody: unknown
    server.use(
      http.post(`${PUBLIC}/exclusive-trips`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(created('EXCLUSIVE_TRIP'), { status: 201 })
      }),
      ...catalog(rates, []),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')
    expect(screen.queryByRole('group', { name: 'Recorrido' })).not.toBeInTheDocument()
    await fillTripForm(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody).not.toHaveProperty('routeId')
  })

  it('cannot be booked on a day without a price', async () => {
    server.use(...catalog([rates[1]]))
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')

    expect(await screen.findByText(/todavía no tiene precio/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reservar y pagar' })).toBeDisabled()
  })

  it('limits the passengers to the maximum of the day', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')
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

    await openDay(user, 'martes 15 de diciembre')
    await fillTripForm(user)
    await user.click(screen.getByRole('radio', { name: 'Ida a Capital' }))
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ese día ya tiene un viaje exclusivo confirmado.',
    )
  })
})
