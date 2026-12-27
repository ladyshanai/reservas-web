import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { company, csrfHandler, problem, companyThatSendsBy } from '../../test/handlers'
import {
  calendarDays,
  created,
  fillCustomer,
  freezeToday,
  openDay,
  PENDING_PAYMENT,
  PUBLIC,
  SENT_CUSTOMER,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Offering, OfferingRate, Slot } from '../catalog'
import { INVALID_CUSTOMER_PHONE } from '../../shared/forms/customer'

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
  routeId: 1,
  route: 'Rojas a Capital',
  freeSeats: 4,
}
const fridaySlot: Slot = {
  id: 11,
  date: '2026-12-18',
  departureTime: '16:00:00',
  routeId: 1,
  route: 'Capital a Rojas',
  freeSeats: 2,
}
const fridayEvening: Slot = { ...fridaySlot, id: 12, departureTime: '20:00:00', freeSeats: 3 }
const rates: OfferingRate[] = [
  { variant: 'STANDARD', routeId: null, amount: 15000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', routeId: null, amount: 18000, currency: 'ARS', validFrom: '2026-12-16' },
]

/** Answers the slots of the asked day only, as the backend does with from=to=day. */
function slotsOfDay(slots: Slot[]) {
  return http.get(`${PUBLIC}/offerings/1/slots`, ({ request }) => {
    const day = new URL(request.url).searchParams.get('from')
    return HttpResponse.json(slots.filter((slot) => slot.date === day))
  })
}

/** Shared handlers. Put test-specific overrides BEFORE them in server.use: the first match wins. */
function bookingFlowHandlers(options: { slots?: Slot[]; rates?: OfferingRate[] } = {}) {
  return [
    csrfHandler,
    http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
    http.get(`${PUBLIC}/offerings/1/calendar`, () =>
      HttpResponse.json(calendarDays(['2026-12-14', '2026-12-18'], ['2026-12-16'])),
    ),
    slotsOfDay(options.slots ?? [mondaySlot, fridaySlot]),
    http.get(`${PUBLIC}/offerings/1/rates`, () => HttpResponse.json(options.rates ?? rates)),
  ]
}

function moneyPattern(amount: string) {
  return new RegExp(`\\$\\s?${amount.replace('.', '\\.')}`)
}

describe('door-to-door booking', () => {
  beforeEach(freezeToday)

  it('shows the month with green days to book, red full days and grey days without service', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    expect(await screen.findByText('diciembre de 2026')).toBeInTheDocument()
    const full = await screen.findByRole('button', { name: 'miércoles 16 de diciembre, sin lugar' })
    expect(full).toHaveAttribute('aria-disabled', 'true')
    expect(
      screen.getByRole('button', { name: 'martes 15 de diciembre, sin servicio' }),
    ).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'lunes 14 de diciembre, disponible' })).toBeEnabled()
    // Past days are told apart from coming days without service; today is marked.
    expect(
      screen.getByRole('button', { name: 'miércoles 9 de diciembre, fecha pasada' }),
    ).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: /^jueves 10 de diciembre/ })).toHaveAttribute(
      'aria-current',
      'date',
    )
    expect(screen.getByText('Sin lugar')).toBeInTheDocument()

    // Neither a full day nor a day without service opens the form.
    await user.click(full)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // The booking starts on its first step.
    expect(screen.getByRole('navigation', { name: 'Paso 1 de 4' })).toBeInTheDocument()
    // Only fixed-price offerings are bookable here, and with one there is nothing to choose.
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })

  it('opens the form of the day in a modal, with the price in force on that date', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    const monday = await openDay(user, 'lunes 14 de diciembre')
    expect(monday).toHaveAccessibleName('Lunes 14 de diciembre')
    expect(await within(monday).findByText(/03:00 · Rojas a Capital/)).toBeInTheDocument()
    expect(within(monday).getByText(/4 lugares libres/)).toHaveTextContent(moneyPattern('15.000'))
    expect(within(monday).getByLabelText('Lugares')).toBeInTheDocument()

    await user.click(within(monday).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    const friday = await openDay(user, 'viernes 18 de diciembre')
    expect(await within(friday).findByText(/2 lugares libres/)).toHaveTextContent(
      moneyPattern('18.000'),
    )
  })

  it('asks for the departure first when the day has more than one', async () => {
    server.use(...bookingFlowHandlers({ slots: [mondaySlot, fridaySlot, fridayEvening] }))
    const user = userEvent.setup()
    renderApp('/reservar')

    const friday = await openDay(user, 'viernes 18 de diciembre')
    await within(friday).findByRole('button', { name: /16:00 · Capital a Rojas/ })
    expect(within(friday).queryByLabelText('Lugares')).not.toBeInTheDocument()

    await user.click(within(friday).getByRole('button', { name: /20:00 · Capital a Rojas/ }))
    expect(within(friday).getByLabelText('Lugares')).toHaveAccessibleDescription(/Hasta 3\./)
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

    await openDay(user, 'lunes 14 de diciembre')
    const seats = await screen.findByLabelText('Lugares')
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
    // Nothing is sent, so nothing is promised.
    expect(screen.getByText(/no enviamos mensajes automáticos/)).toBeInTheDocument()
    expect(screen.queryByText(/mandamos por/)).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(sentBody).toEqual({
      slotId: 10,
      seats: 2,
      originAddress: 'San Martín 123, Rojas',
      destinationAddress: 'Aeroparque',
      flightCode: 'AR1234',
      paymentMethod: 'ONLINE',
      customer: { ...SENT_CUSTOMER, email: 'ana@example.com' },
    })
  })

  it('lets the customer choose how to pay when there are several ways', async () => {
    let sentBody: Record<string, unknown> | undefined
    const cash = { instructions: 'En la oficina', holder: null, alias: null, account: null }
    server.use(
      http.get(PUBLIC, () =>
        HttpResponse.json({ ...company, paymentMethods: ['ONLINE', 'TRANSFER', 'CASH'] }),
      ),
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          {
            ...created('DOOR_TO_DOOR', PENDING_PAYMENT),
            paymentOptions: { online: true, transfer: null, cash },
          },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(await screen.findByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Aeroparque')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar' }))
    expect(await screen.findByText('Elegí cómo vas a pagar')).toBeInTheDocument()
    expect(sentBody).toBeUndefined()

    await user.click(screen.getByRole('radio', { name: 'Mercado Pago' }))
    expect(screen.getByRole('button', { name: 'Reservar y pagar' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Efectivo' }))
    await user.click(screen.getByRole('button', { name: 'Reservar' }))

    expect(
      await screen.findByText('Te guardamos el lugar mientras le pagás a la empresa.'),
    ).toBeInTheDocument()
    expect(screen.getByText('En la oficina')).toBeInTheDocument()
    expect(sentBody?.paymentMethod).toBe('CASH')
  })

  it('shows the methods again when the company changed them meanwhile', async () => {
    let paymentMethods = ['ONLINE', 'CASH']
    server.use(
      http.get(PUBLIC, () => HttpResponse.json({ ...company, paymentMethods })),
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, () => {
        paymentMethods = ['ONLINE', 'TRANSFER']
        const message = 'Ese medio de pago ya no está disponible. Elegí otro.'
        return problem(422, message, { errors: { paymentMethod: message } })
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(await screen.findByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Aeroparque')
    await fillCustomer(user)
    await user.click(screen.getByRole('radio', { name: 'Efectivo' }))
    await user.click(screen.getByRole('button', { name: 'Reservar' }))

    expect(await screen.findByRole('radio', { name: 'Transferencia' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Efectivo' })).not.toBeInTheDocument()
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

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody).not.toHaveProperty('flightCode')
    expect(sentBody.customer).toEqual(SENT_CUSTOMER)
  })

  it('sends the booking code by SMS when the customer chooses it', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      companyThatSendsBy('WHATSAPP', 'SMS'),
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(created('DOOR_TO_DOOR', PENDING_PAYMENT), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    expect(screen.getByRole('radio', { name: 'WhatsApp' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'SMS' }))
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText(/Te lo mandamos por SMS al ••••\d{4}\./)).toBeInTheDocument()
    expect(sentBody.customer).toEqual({ ...SENT_CUSTOMER, notifyBy: 'SMS' })
  })

  it('uses the only channel of the company without asking', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      companyThatSendsBy('SMS'),
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(created('DOOR_TO_DOOR', PENDING_PAYMENT), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    expect(screen.queryByRole('radio', { name: 'SMS' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText(/Te lo mandamos por SMS al ••••\d{4}\./)).toBeInTheDocument()
    expect(sentBody.customer).toEqual({ ...SENT_CUSTOMER, notifyBy: 'SMS' })
  })

  it('does not allow more seats than the free ones', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'viernes 18 de diciembre')
    const seats = await screen.findByLabelText('Lugares')
    await user.clear(seats)
    await user.type(seats, '3')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Lugares')).toHaveAccessibleDescription(
      /Podés reservar hasta 2 lugares/,
    )
  })

  it('follows the limits of the company and tells until when it can be cancelled', async () => {
    const [parcel, regular, exclusiveTrip] = company.offerings
    server.use(
      http.get(PUBLIC, () =>
        HttpResponse.json({
          ...company,
          cancellationNoticeHours: 24,
          offerings: [parcel, { ...regular, maxSeats: 1, windowDays: 8 }, exclusiveTrip],
        }),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    const monday = await openDay(user, 'lunes 14 de diciembre')
    // Nothing to browse after the last day the company takes.
    expect(screen.queryByRole('button', { name: 'Mes siguiente', hidden: true })).toBeDisabled()
    expect(
      within(monday).getByText(/podés cancelarla vos hasta las 03:00 del domingo 13\/12\/2026/),
    ).toBeInTheDocument()

    const seats = within(monday).getByLabelText('Lugares')
    expect(seats).toHaveAccessibleDescription('Hasta 1.')
    await user.clear(seats)
    await user.type(seats, '2')
    await user.click(within(monday).getByRole('button', { name: 'Reservar y pagar' }))
    expect(seats).toHaveAccessibleDescription(/Podés reservar 1 lugar/)
  })

  it('warns when it is too late to cancel once confirmed', async () => {
    server.use(
      http.get(PUBLIC, () => HttpResponse.json({ ...company, cancellationNoticeHours: 72 })),
      http.get(`${PUBLIC}/offerings/1/calendar`, () =>
        HttpResponse.json(calendarDays(['2026-12-12'])),
      ),
      ...bookingFlowHandlers({ slots: [{ ...mondaySlot, date: '2026-12-12' }] }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    const saturday = await openDay(user, 'sábado 12 de diciembre')
    expect(within(saturday).getByText(/Falta menos de 72 horas para salir/)).toBeInTheDocument()
  })

  it('shows the backend error and reloads the departures when the booking fails', async () => {
    let slotRequests = 0
    server.use(
      http.get(`${PUBLIC}/offerings/1/slots`, () => {
        slotRequests += 1
        return HttpResponse.json([mondaySlot])
      }),
      http.post(`${PUBLIC}/bookings`, () =>
        problem(422, 'No hay lugares suficientes en esta salida.'),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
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

    const monday = await openDay(user, 'lunes 14 de diciembre')
    expect(await within(monday).findByText(/Sin precio cargado/)).toBeInTheDocument()
    expect(
      within(monday).getByText(/Todavía no hay precio cargado para esta fecha/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reservar y pagar' })).not.toBeInTheDocument()
  })

  it('only offers door to door: the fixed-price exclusive trip has its own page', async () => {
    server.use(
      http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
      ...bookingFlowHandlers(),
    )
    renderApp('/reservar')

    expect(
      await screen.findByRole('button', { name: 'lunes 14 de diciembre, disponible' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })
})

describe('customer data', () => {
  beforeEach(freezeToday)

  it('asks for the name and a valid phone, but not for an email', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(screen.getByLabelText('Teléfono'), 'abc')
    await user.type(screen.getByLabelText('Email (opcional)'), 'no-es-un-email')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText(INVALID_CUSTOMER_PHONE)).toBeInTheDocument()
    expect(screen.getByText('El email no es válido')).toBeInTheDocument()
  })

  it('rejects a phone without area code before sending it', async () => {
    let sent = false
    server.use(
      http.post(`${PUBLIC}/bookings`, () => {
        sent = true
        return HttpResponse.json({})
      }),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await openDay(user, 'lunes 14 de diciembre')
    expect(screen.getByLabelText('Teléfono')).toHaveAccessibleDescription(/sin 0 ni 15/)
    await user.type(screen.getByLabelText('Teléfono'), '15 408616')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText(INVALID_CUSTOMER_PHONE)).toBeInTheDocument()
    expect(sent).toBe(false)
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

    await openDay(user, 'lunes 14 de diciembre')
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

    await openDay(user, 'lunes 14 de diciembre')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await fillCustomer(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Llegaste al límite de 4 reservas')
  })
})
