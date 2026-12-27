import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import {
  calendarDays,
  chooseDay,
  created,
  fillCustomer,
  freezeToday,
  nextStep,
  PENDING_PAYMENT,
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
const tripCalendar = http.get(`${PUBLIC}/exclusive-trips/calendar`, () =>
  HttpResponse.json(calendarDays(['2026-12-15', '2026-12-17', '2027-01-02'], ['2026-12-19'])),
)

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

type User = ReturnType<typeof userEvent.setup>

async function toTrip(
  user: User,
  { day = 'martes 15 de diciembre', route = 'Ida a Capital' } = {},
) {
  await chooseDay(user, day)
  await user.type(await screen.findByLabelText('Horario deseado'), '08:30')
  if (route) await user.click(screen.getByRole('radio', { name: route }))
  await nextStep(user, 'Origen, destino y pasajeros')
}

async function toReview(user: User, options?: Parameters<typeof toTrip>[1]) {
  await toTrip(user, options)
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Ezeiza')
  await user.click(screen.getByRole('button', { name: 'Agregar uno' }))
  await nextStep(user, 'Tus datos')
  await fillCustomer(user)
  await nextStep(user, 'Revisá tu viaje')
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
      screen.getByRole('button', { name: 'sábado 19 de diciembre, completo' }),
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
    expect(screen.queryByLabelText('Horario deseado')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('heading', { name: 'Jueves 17 de diciembre' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Horario deseado')).toBeInTheDocument()
  })

  it('books a day at its fixed price and shows the booking code', async () => {
    let sentBody: unknown
    server.use(
      http.post(`${PUBLIC}/exclusive-trips`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          created('EXCLUSIVE_TRIP', { offeringName: 'Viaje exclusivo', ...PENDING_PAYMENT }),
          {
            status: 201,
          },
        )
      }),
      ...catalog(),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/viaje-exclusivo')

    await toReview(user)
    // Everything is in sight before paying.
    const day = within(screen.getByRole('group', { name: 'Fecha y horario' }))
    expect(day.getByText('Martes 15 de diciembre, 08:30 h')).toBeInTheDocument()
    expect(day.getByText('Ida a Capital')).toBeInTheDocument()
    const trip = within(screen.getByRole('group', { name: 'Origen, destino y pasajeros' }))
    expect(trip.getByText('Ezeiza')).toBeInTheDocument()
    expect(trip.getByText('2')).toBeInTheDocument()
    expect(screen.getByText(/^\$\s?90\.000$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(
      screen.getByText(/Te guardamos el día, pero todavía no es una reserva confirmada/),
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
  })

  it('shows on each route its price in force on the chosen day', async () => {
    server.use(...catalog([...rates, { ...rates[0], routeId: 21, amount: 70000 }]))
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await chooseDay(user, 'martes 15 de diciembre')
    expect(await screen.findByRole('radio', { name: 'Ida a Capital' })).toHaveAccessibleDescription(
      /\$\s?90\.000/,
    )
    expect(screen.getByRole('radio', { name: 'Búsqueda en Capital' })).toHaveAccessibleDescription(
      /\$\s?70\.000/,
    )

    await chooseDay(user, 'jueves 17 de diciembre')
    expect(screen.getByRole('radio', { name: 'Ida a Capital' })).toHaveAccessibleDescription(
      /\$\s?100\.000/,
    )
  })

  it('asks for the day, then for the route and the time, before going on', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await screen.findByRole('button', { name: 'martes 15 de diciembre, disponible' })
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Elegí un día para continuar.')).toBeInTheDocument()

    await chooseDay(user, 'martes 15 de diciembre')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Elegí el recorrido')).toBeInTheDocument()
    expect(screen.getByText('Indicá el horario (por ejemplo 08:30)')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Ida a Capital' }))
    expect(screen.queryByText('Elegí el recorrido')).not.toBeInTheDocument()
  })

  it('only shows the price and the time when the company has no routes to choose', async () => {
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

    await chooseDay(user, 'martes 15 de diciembre')
    expect(await screen.findByText(/^\$\s?90\.000$/)).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Recorrido' })).not.toBeInTheDocument()
    await toReview(user, { route: '' })
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody).not.toHaveProperty('routeId')
  })

  it('cannot be booked on a day without a price', async () => {
    server.use(...catalog([rates[1]]))
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await chooseDay(user, 'martes 15 de diciembre')

    expect(await screen.findByText(/todavía no tiene precio/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('heading', { level: 1, name: '¿Cuándo viajás?' })).toBeInTheDocument()
  })

  it('limits the passengers to the maximum of the day', async () => {
    server.use(...catalog())
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await toTrip(user)
    const add = screen.getByRole('button', { name: 'Agregar uno' })
    for (let times = 0; times < 5; times++) await user.click(add)

    expect(within(screen.getByRole('group', { name: 'Pasajeros' })).getByText('4')).toBeVisible()
    expect(add).toHaveAttribute('aria-disabled', 'true')
  })

  it('asks for a smaller group when the new day takes fewer passengers', async () => {
    server.use(
      http.get(`${PUBLIC}/exclusive-trips/available-days`, () =>
        HttpResponse.json([days[0], { ...days[1], maxPassengers: 1 }]),
      ),
      ...catalog(),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Editar Fecha y horario' }))
    await chooseDay(user, 'jueves 17 de diciembre')
    await nextStep(user, 'Origen, destino y pasajeros')
    // What was typed is still there; only the group does not fit.
    expect(screen.getByLabelText('Dirección de destino')).toHaveValue('Ezeiza')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText('Puede viajar 1 pasajero')).toBeInTheDocument()
  })

  it('goes back to the calendar and says why when the day was taken meanwhile', async () => {
    let isTaken = false
    server.use(
      http.get(`${PUBLIC}/exclusive-trips/available-days`, () =>
        HttpResponse.json(isTaken ? days.slice(1) : days),
      ),
      http.post(`${PUBLIC}/exclusive-trips`, () => {
        isTaken = true
        return problem(409, 'Ese día ya tiene un viaje exclusivo confirmado.')
      }),
      ...catalog(),
    )
    const user = userEvent.setup()
    renderApp('/viaje-exclusivo')

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('heading', { level: 1, name: '¿Cuándo viajás?' })).toBeVisible()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ese día ya tiene un viaje exclusivo confirmado.',
    )
    expect(screen.getByText('Ese día ya no está disponible. Elegí otro día.')).toBeInTheDocument()
  })
})
