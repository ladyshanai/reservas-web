import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { company, csrfHandler, problem, companyThatSendsBy } from '../../test/handlers'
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

async function toTrip(user: UserEvent, day = 'lunes 14 de diciembre') {
  await chooseDay(user, day)
  await screen.findByRole('radio', { checked: true })
  await nextStep(user, 'Pasajeros y direcciones')
}

async function toContact(user: UserEvent, day?: string) {
  await toTrip(user, day)
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
  await nextStep(user, 'Tus datos')
}

async function toReview(user: UserEvent, day?: string) {
  await toContact(user, day)
  await fillCustomer(user)
  await nextStep(user, 'Revisá tu reserva')
}

describe('door-to-door booking', () => {
  beforeEach(freezeToday)

  it('tells apart the days with room, full, closed and without service', async () => {
    server.use(
      http.get(`${PUBLIC}/offerings/1/calendar`, () =>
        HttpResponse.json([
          ...calendarDays(['2026-12-14'], ['2026-12-16']),
          { date: '2026-12-25', status: 'CLOSED' },
        ]),
      ),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    expect(await screen.findByText('diciembre de 2026')).toBeInTheDocument()
    const full = await screen.findByRole('button', { name: 'miércoles 16 de diciembre, completo' })
    expect(full).toHaveAttribute('aria-disabled', 'true')
    const closed = screen.getByRole('button', { name: 'viernes 25 de diciembre, cerrado' })
    expect(closed).toHaveAttribute('aria-disabled', 'true')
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
    const legend = within(screen.getByRole('list', { name: 'Referencias' }))
    expect(legend.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Disponible',
      'Completo',
      'Cerrado',
      'Sin servicio',
    ])

    // Neither a full day nor a closed one shows departures.
    await user.click(full)
    await user.click(closed)
    expect(screen.getByText('Elegí un día para ver sus salidas.')).toBeInTheDocument()
    // The booking starts on its first step.
    expect(screen.getByRole('navigation', { name: 'Paso 1 de 4' })).toBeInTheDocument()
    // Only fixed-price offerings are bookable here, and with one there is nothing to choose.
    expect(screen.queryByRole('button', { name: 'Viaje exclusivo' })).not.toBeInTheDocument()
  })

  it('offers the next day with room, also when it is in another month', async () => {
    server.use(
      http.get(`${PUBLIC}/offerings/1/calendar`, () =>
        HttpResponse.json(calendarDays(['2027-01-04'], ['2026-12-14'])),
      ),
      ...bookingFlowHandlers({ slots: [{ ...mondaySlot, date: '2027-01-04' }] }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    expect(await screen.findByText('Próxima fecha con lugar')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Elegir el lunes 4 de enero' }))
    expect(
      screen.getByRole('heading', { name: 'Salidas del lunes 4 de enero' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'lunes 4 de enero, disponible' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('says so when no day has room', async () => {
    server.use(
      http.get(`${PUBLIC}/offerings/1/calendar`, () =>
        HttpResponse.json(calendarDays([], ['2026-12-14'])),
      ),
      ...bookingFlowHandlers(),
    )
    renderApp('/reservar')

    expect(await screen.findByText('Por ahora no hay fechas con lugar.')).toBeInTheDocument()
    expect(screen.queryByText('Próxima fecha con lugar')).not.toBeInTheDocument()
  })

  it('shows the departures of the day beside the calendar, with the price in force on that date', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await chooseDay(user, 'lunes 14 de diciembre')
    const monday = await screen.findByRole('radio', { name: '03:00 h' })
    // The only one: nothing to choose, and nothing covers the calendar.
    expect(monday).toBeChecked()
    expect(monday).toHaveAccessibleDescription(/Rojas a Capital .*15\.000 4 lugares/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await chooseDay(user, 'viernes 18 de diciembre')
    expect(await screen.findByRole('radio', { name: '16:00 h' })).toHaveAccessibleDescription(
      /Capital a Rojas .*18\.000 2 lugares/,
    )
  })

  it('asks for the departure first when the day has more than one', async () => {
    server.use(...bookingFlowHandlers({ slots: [mondaySlot, fridaySlot, fridayEvening] }))
    const user = userEvent.setup()
    renderApp('/reservar')

    await user.click(await screen.findByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Elegí un día para continuar.')).toBeInTheDocument()

    await chooseDay(user, 'viernes 18 de diciembre')
    const evening = await screen.findByRole('radio', { name: '20:00 h' })
    expect(screen.getByRole('radio', { name: '16:00 h' })).not.toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Elegí una salida para continuar.')).toBeInTheDocument()

    await user.click(evening)
    await nextStep(user, 'Pasajeros y direcciones')
    expect(screen.getByRole('group', { name: 'Pasajeros' })).toHaveAccessibleDescription(
      'Quedan 3 lugares.',
    )
  })

  it('shows the full departures of the day, which cannot be chosen', async () => {
    const asked: (string | null)[] = []
    server.use(
      http.get(`${PUBLIC}/offerings/1/slots`, ({ request }) => {
        asked.push(new URL(request.url).searchParams.get('includeFull'))
        return HttpResponse.json([{ ...fridaySlot, freeSeats: 0 }, fridayEvening])
      }),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await chooseDay(user, 'viernes 18 de diciembre')
    const full = await screen.findByRole('radio', { name: '16:00 h' })
    expect(full).toBeDisabled()
    expect(full).toHaveAccessibleDescription(/Completa/)
    // The only one left is already chosen.
    expect(screen.getByRole('radio', { name: '20:00 h' })).toBeChecked()
    expect(asked).toEqual(['true'])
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

    await toTrip(user)
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }))
    expect(screen.getByText(/^2 lugares de/)).toHaveTextContent(moneyPattern('15.000'))
    expect(screen.getByText(moneyPattern('30.000'))).toBeInTheDocument()
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123, Rojas')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Aeroparque')
    await user.click(screen.getByRole('checkbox', { name: 'Voy o vengo de un aeropuerto' }))
    await user.type(screen.getByLabelText('Código de vuelo (opcional)'), 'AR1234')
    await nextStep(user, 'Tus datos')
    await fillCustomer(user, 'ana@example.com')
    await nextStep(user, 'Revisá tu reserva')

    expect(screen.getByRole('navigation', { name: 'Paso 4 de 4' })).toBeInTheDocument()
    const departure = screen.getByRole('group', { name: 'Salida' })
    expect(departure).toHaveTextContent('Lunes 14 de diciembre, 03:00 h')
    expect(departure).toHaveTextContent('Rojas a Capital')
    const trip = screen.getByRole('group', { name: 'Pasajeros y direcciones' })
    expect(trip).toHaveTextContent(/Pasajeros2.*San Martín 123, Rojas.*Aeroparque.*AR1234/)
    expect(screen.getByRole('group', { name: 'Contacto' })).toHaveTextContent(
      /Ana Pérez.*2474 55-1234.*ana@example\.com/,
    )
    expect(screen.getByText(/^Total/)).toHaveTextContent(moneyPattern('30.000'))
    expect(screen.getByText('Mercado Pago')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(screen.getByRole('heading', { name: 'Pagá para confirmar' })).toHaveFocus()
    expect(screen.getByText(/todavía no es una reserva confirmada/)).toBeInTheDocument()
    expect(screen.getByText(/Falta pagar/)).toHaveTextContent(/\$\s?30\.000/)
    expect(screen.getByText(/Te guardamos los lugares hasta las \d\d:\d\d/)).toBeInTheDocument()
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

  it('goes back with the Back button of the phone without losing what was typed', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    const { router } = renderApp('/reservar')

    await toContact(user)
    await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
    await act(() => router.navigate(-1))
    expect(await screen.findByLabelText('Dirección de origen')).toHaveValue('San Martín 123')
    await user.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByRole('radio', { name: '03:00 h' })).toBeChecked()

    await nextStep(user, 'Pasajeros y direcciones')
    await nextStep(user, 'Tus datos')
    expect(screen.getByLabelText('Nombre y apellido')).toHaveValue('Ana Pérez')
    // The history only knows the number of the step, never the data.
    expect(JSON.stringify(router.state.location.state)).not.toMatch(/Ana|San Martín/)
  })

  it('edits a part from the review and goes on from there', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    const { router } = renderApp('/reservar')

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Editar Pasajeros y direcciones' }))
    const origin = await screen.findByLabelText('Dirección de origen')
    await user.clear(origin)
    await user.type(origin, 'Belgrano 9')
    await nextStep(user, 'Tus datos')
    await nextStep(user, 'Revisá tu reserva')
    expect(screen.getByText('Belgrano 9')).toBeInTheDocument()

    // The steps stay one after the other: Back does not jump to the review again.
    await act(() => router.navigate(-1))
    expect(await screen.findByRole('heading', { level: 1, name: 'Tus datos' })).toBeInTheDocument()
  })

  it('starts again from the first step when the departure is changed', async () => {
    server.use(...bookingFlowHandlers({ slots: [mondaySlot, fridaySlot, fridayEvening] }))
    const user = userEvent.setup()
    const { router } = renderApp('/reservar')

    await toTrip(user)
    await user.click(screen.getByRole('button', { name: 'Cambiar la salida' }))
    await chooseDay(user, 'viernes 18 de diciembre')
    await screen.findByRole('radio', { name: '16:00 h' })
    // Forward leads nowhere without a departure.
    await act(() => router.navigate(1))
    expect(
      await screen.findByRole('heading', { level: 1, name: '¿Cuándo viajás?' }),
    ).toBeInTheDocument()
  })

  it('does not go on until the step is right, and drops each error when its field changes', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await toTrip(user)
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    // Enter works as "Continuar".
    await user.keyboard('{Enter}')
    const destination = screen.getByLabelText('Dirección de destino')
    await waitFor(() => expect(destination).toHaveFocus())
    expect(destination).toHaveAccessibleDescription('La dirección de destino es obligatoria')
    expect(screen.getByLabelText('Dirección de origen')).toBeValid()

    await user.type(destination, 'C')
    expect(destination).toBeValid()
    // The next step does not start with errors.
    await nextStep(user, 'Tus datos')
    expect(screen.queryByText('El nombre es obligatorio')).not.toBeInTheDocument()
  })

  it('forgets the flight of who does not go to an airport', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await toTrip(user)
    const airport = screen.getByRole('checkbox', { name: 'Voy o vengo de un aeropuerto' })
    expect(screen.queryByLabelText('Código de vuelo (opcional)')).not.toBeInTheDocument()
    await user.click(airport)
    await user.type(screen.getByLabelText('Código de vuelo (opcional)'), 'AR1234')
    await user.click(airport)
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await nextStep(user, 'Tus datos')
    await fillCustomer(user)
    await nextStep(user, 'Revisá tu reserva')
    expect(screen.queryByText('AR1234')).not.toBeInTheDocument()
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar' }))
    expect(await screen.findByText('Elegí cómo vas a pagar')).toBeInTheDocument()
    expect(sentBody).toBeUndefined()

    await user.click(screen.getByRole('radio', { name: 'Mercado Pago' }))
    expect(screen.getByRole('button', { name: 'Reservar y pagar' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Efectivo' }))
    await user.click(screen.getByRole('button', { name: 'Reservar' }))

    expect(await screen.findByText(/Le pagás directamente a la empresa/)).toBeInTheDocument()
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

    await toReview(user)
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody).not.toHaveProperty('flightCode')
    expect(sentBody.customer).toEqual(SENT_CUSTOMER)
  })

  it('sends the booking once however fast the button is pressed', async () => {
    let requests = 0
    server.use(
      ...bookingFlowHandlers(),
      http.post(`${PUBLIC}/bookings`, () => {
        requests += 1
        return HttpResponse.json(created('DOOR_TO_DOOR'), { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await toReview(user)
    await user.dblClick(screen.getByRole('button', { name: 'Reservar y pagar' }))
    await screen.findByLabelText('Código de reserva')
    expect(requests).toBe(1)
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

    await toContact(user)
    await fillCustomer(user)
    expect(screen.getByRole('radio', { name: 'WhatsApp' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'SMS' }))
    await nextStep(user, 'Revisá tu reserva')
    expect(screen.getByRole('group', { name: 'Contacto' })).toHaveTextContent('Código porSMS')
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

    await toContact(user)
    await fillCustomer(user)
    expect(screen.queryByRole('radio', { name: 'SMS' })).not.toBeInTheDocument()
    await nextStep(user, 'Revisá tu reserva')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByText(/Te lo mandamos por SMS al ••••\d{4}\./)).toBeInTheDocument()
    expect(sentBody.customer).toEqual({ ...SENT_CUSTOMER, notifyBy: 'SMS' })
  })

  it('does not allow more seats than the free ones', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await toTrip(user, 'viernes 18 de diciembre')
    const add = screen.getByRole('button', { name: 'Agregar uno' })
    await user.click(add)
    expect(add).toHaveAttribute('aria-disabled', 'true')
    await user.click(add)
    expect(within(screen.getByRole('group', { name: 'Pasajeros' })).getByText('2')).toBeVisible()
  })

  it('asks to lower the passengers when the new departure has fewer seats', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await toTrip(user)
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }))
    await user.click(screen.getByRole('button', { name: 'Agregar uno' }))
    await user.click(screen.getByRole('button', { name: 'Volver' }))
    await screen.findByRole('heading', { level: 1, name: '¿Cuándo viajás?' })
    await toTrip(user, 'viernes 18 de diciembre')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    const passengers = screen.getByRole('group', { name: 'Pasajeros' })
    await waitFor(() =>
      expect(passengers).toHaveAccessibleDescription(/Podés reservar hasta 2 lugares/),
    )
    await user.click(screen.getByRole('button', { name: 'Quitar uno' }))
    await nextStep(user, 'Tus datos')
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

    await screen.findByRole('button', { name: 'lunes 14 de diciembre, disponible' })
    // Nothing to browse after the last day the company takes.
    expect(screen.getByRole('button', { name: 'Mes siguiente' })).toBeDisabled()
    await toTrip(user)
    expect(screen.getByRole('group', { name: 'Pasajeros' })).toHaveAccessibleDescription(
      'Quedan 4 lugares. Hasta 1 por reserva.',
    )
    expect(screen.getByRole('button', { name: 'Agregar uno' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await nextStep(user, 'Tus datos')
    await fillCustomer(user)
    await nextStep(user, 'Revisá tu reserva')
    expect(
      screen.getByText(/podés cancelarla vos hasta las 03:00 del domingo 13\/12\/2026/),
    ).toBeInTheDocument()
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

    await toReview(user, 'sábado 12 de diciembre')
    expect(screen.getByText(/Falta menos de 72 horas para salir/)).toBeInTheDocument()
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No hay lugares suficientes en esta salida.',
    )
    await waitFor(() => expect(slotRequests).toBe(2))
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Revisá tu reserva')
  })

  it('goes back to the departures, with the reason, when the chosen one filled up meanwhile', async () => {
    let freeSeats = 4
    server.use(
      http.get(`${PUBLIC}/offerings/1/slots`, () =>
        HttpResponse.json([
          { ...mondaySlot, freeSeats },
          { ...mondaySlot, id: 13, departureTime: '15:30:00' },
        ]),
      ),
      http.post(`${PUBLIC}/bookings`, () => {
        freeSeats = 0
        return problem(422, 'No hay lugares suficientes en esta salida.')
      }),
      ...bookingFlowHandlers(),
    )
    const user = userEvent.setup()
    renderApp('/reservar')

    await chooseDay(user, 'lunes 14 de diciembre')
    await user.click(await screen.findByRole('radio', { name: '03:00 h' }))
    await nextStep(user, 'Pasajeros y direcciones')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
    await nextStep(user, 'Tus datos')
    await fillCustomer(user)
    await nextStep(user, 'Revisá tu reserva')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('radio', { name: '03:00 h' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('No hay lugares suficientes')
    // Another one, and nothing to type again.
    await user.click(screen.getByRole('radio', { name: '15:30 h' }))
    await nextStep(user, 'Pasajeros y direcciones')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Dirección de origen')).toHaveValue('San Martín 123')
  })

  it('does not offer booking when the date has no price yet', async () => {
    server.use(...bookingFlowHandlers({ rates: [] }))
    const user = userEvent.setup()
    renderApp('/reservar')

    await chooseDay(user, 'lunes 14 de diciembre')
    const departure = await screen.findByRole('radio', { name: '03:00 h' })
    expect(departure).toBeDisabled()
    expect(departure).toHaveAccessibleDescription(/Sin precio/)
    expect(screen.getByText(/Todavía no hay precio cargado para esta fecha/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('navigation', { name: 'Paso 1 de 4' })).toBeInTheDocument()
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

    await toContact(user)
    await user.type(screen.getByLabelText('Teléfono'), 'abc')
    await user.type(screen.getByLabelText('Email (opcional)'), 'no-es-un-email')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText(INVALID_CUSTOMER_PHONE)).toBeInTheDocument()
    expect(screen.getByText('El email no es válido')).toBeInTheDocument()
  })

  it('rejects a phone without area code before sending it', async () => {
    server.use(...bookingFlowHandlers())
    const user = userEvent.setup()
    renderApp('/reservar')

    await toContact(user)
    await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
    expect(screen.getByLabelText('Teléfono')).toHaveAccessibleDescription(/sin 0 ni 15/)
    await user.type(screen.getByLabelText('Teléfono'), '15 408616')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText(INVALID_CUSTOMER_PHONE)).toBeInTheDocument()
    // It never gets to the step that sends it.
    expect(screen.getByRole('navigation', { name: 'Paso 3 de 4' })).toBeInTheDocument()
  })

  it('goes back to the step of the field the backend rejects', async () => {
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    const phone = await screen.findByLabelText('Teléfono')
    expect(phone).toHaveAccessibleDescription(/El teléfono no es válido/)
    expect(phone).toHaveFocus()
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

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Llegaste al límite de 4 reservas')
  })
})
