import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import {
  API,
  admin,
  csrfHandler,
  emptyDashboard,
  emptyDoorToDoor,
  loggedInAs,
  problem,
} from '../../test/handlers'
import { parcelSearch } from '../../test/parcelSearch'
import { calendarDays, freezeToday, PUBLIC } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import { showWideScreen } from '../../test/viewport'
import type { ExclusiveTrip } from '../exclusiveTrips'
import type { Parcel } from '../parcels'
import type {
  AdminExclusiveTrip,
  AdminParcel,
  AgendaSlot,
  BookingPayment,
  DoorToDoorBooking,
  ParcelSearch,
} from './types'

const ana = { name: 'Ana Pérez', phone: '2474 111222', email: null }

function parcel(overrides: Partial<Parcel> = {}): AdminParcel {
  return {
    customer: ana,
    offeringName: 'Paquetería',
    parcel: {
      id: 7,
      bookingId: 70,
      bookingCode: '33YMZCEX',
      status: 'REQUESTED',
      type: 'SHIPMENT',
      date: '2026-12-14',
      departureTime: '03:00:00',
      routeId: 1,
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

function trip(
  overrides: Partial<ExclusiveTrip> = {},
  payment: BookingPayment | null = null,
): AdminExclusiveTrip {
  return {
    customer: ana,
    offeringName: 'Viaje exclusivo',
    paymentDueAt: null,
    paymentMethod: null,
    payment,
    trip: {
      id: 5,
      bookingId: 50,
      bookingCode: '44ABCDEF',
      status: 'REQUESTED',
      date: '2026-12-15',
      requestedTime: '08:30:00',
      agreedTime: null,
      route: 'Ida a Capital',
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
    offeringCode: 'DOOR_TO_DOOR',
    offeringName: 'Puerta a puerta',
    passengers: [{ bookingId: 1, status: 'CONFIRMED' }],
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
    date: '2026-12-14',
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    offeringName: 'Puerta a puerta',
    originAddress: 'San Martín 123',
    destinationAddress: 'Aeroparque',
    flightCode: 'AR1234',
    appliedPrice: 30000,
    paymentDueAt: null,
    paymentMethod: null,
    payment: null,
    ...overrides,
  }
}

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${API}/admin/offerings/2/rates`, () =>
    HttpResponse.json([
      { variant: 'MEDIUM', routeId: null, amount: 6000, currency: 'ARS', validFrom: '2026-12-01' },
      { variant: 'SMALL', routeId: null, amount: 3000, currency: 'ARS', validFrom: '2026-12-01' },
    ]),
  ),
]

describe('admin door to door', () => {
  it('shows the confirmed bookings of the day from the URL and changes day with the calendar', async () => {
    const requests: string[] = []
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, ({ request }) => {
        const params = new URL(request.url).searchParams
        requests.push(params.toString())
        return HttpResponse.json(params.get('date') === '2026-12-14' ? [doorToDoorBooking()] : [])
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    expect(await screen.findByRole('heading', { name: 'Puerta a puerta', level: 1 })).toBeVisible()
    expect(screen.getByRole('button', { name: 'lunes 14 de diciembre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const booking = await screen.findByRole('article', {
      name: '03:00 · Rojas a Capital · Ana Pérez',
    })
    expect(screen.getByRole('button', { name: 'Confirmadas 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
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

    expect(await screen.findByText('No hay salidas este día.')).toBeVisible()
    expect(router.state.location.search).toBe('?fecha=2026-12-15&estado=CONFIRMED')
    expect(requests).toEqual(['date=2026-12-14', 'date=2026-12-15'])
  })

  it('counts every status of the day and filters without asking again', async () => {
    let requests = 0
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () => {
        requests += 1
        return HttpResponse.json([
          doorToDoorBooking(),
          doorToDoorBooking({ bookingId: 99, bookingCode: '66CANCEL', status: 'CANCELLED' }),
        ])
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    expect(await screen.findByRole('button', { name: 'Confirmadas 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await screen.findAllByRole('article')).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Canceladas 1' }))
    const booking = await screen.findByRole('article')
    expect(within(booking).getByText('Cancelada')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Todos 2' }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(router.state.location.search).toBe('?fecha=2026-12-14&estado=todos')
    expect(requests).toBe(1)
  })

  it('ignores an unknown status in the URL and moves through months', async () => {
    server.use(...emptyDoorToDoor, ...asAdmin)
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=<script>')

    expect(await screen.findByRole('button', { name: /^Confirmadas/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('diciembre de 2026')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    expect(screen.getByText('enero de 2027')).toBeVisible()
    expect(screen.getByRole('button', { name: 'jueves 14 de enero' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('groups the bookings by departure with their occupancy and sums up the day', async () => {
    freezeToday()
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () =>
        HttpResponse.json([doorToDoorBooking()]),
      ),
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: [
            agendaSlot(),
            agendaSlot({
              slot: {
                ...agendaSlot().slot,
                id: 11,
                departureTime: '16:00:00',
                route: 'Capital a Rojas',
                bookedSeats: 4,
              },
              passengers: [],
            }),
          ],
          exclusiveTrips: [],
        }),
      ),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    const outbound = await screen.findByRole('region', { name: '03:00 Rojas a Capital' })
    expect(await within(outbound).findByText('2 de 4 lugares')).toBeInTheDocument()
    expect(within(outbound).getByText(/2 libres/)).toBeInTheDocument()
    expect(within(outbound).getByRole('article', { name: /Ana Pérez/ })).toBeInTheDocument()

    const back = screen.getByRole('region', { name: '16:00 Capital a Rojas' })
    expect(within(back).getByText(/Completa/)).toBeInTheDocument()
    expect(within(back).getByText('Sin reservas con este estado.')).toBeInTheDocument()

    expect(screen.getByText('Reservas confirmadas').nextSibling).toHaveTextContent('1')
    expect(screen.getByText('Salidas activas').nextSibling).toHaveTextContent('2')
    expect(screen.getByText('Lugares libres').nextSibling).toHaveTextContent('2')
  })

  it('still shows the bookings when the occupancy cannot be loaded', async () => {
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () =>
        HttpResponse.json([doorToDoorBooking()]),
      ),
      http.get(`${API}/admin/agenda`, () => problem(500, 'Error interno')),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    expect(await screen.findByRole('article', { name: /Ana Pérez/ })).toBeInTheDocument()
    expect(await screen.findByText(/No se pudo cargar la ocupación/)).toBeInTheDocument()
    expect(screen.queryByText(/lugares$/)).toHaveTextContent('2 lugares')
  })

  it('marks the days with bookings, past ones too, and the coming departures', async () => {
    freezeToday()
    const ranges: string[] = []
    server.use(
      http.get(`${PUBLIC}/offerings/1/calendar`, ({ request }) => {
        const params = new URL(request.url).searchParams
        ranges.push(`${params.get('from')} ${params.get('to')}`)
        return HttpResponse.json(calendarDays(['2026-12-14', '2026-12-15'], ['2026-12-16']))
      }),
      http.get(`${API}/admin/door-to-door-bookings/days`, () =>
        HttpResponse.json([
          { date: '2026-12-07', bookings: 1 },
          { date: '2026-12-15', bookings: 3 },
          { date: '2026-12-16', bookings: 2 },
        ]),
      ),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta')

    expect(
      await screen.findByRole('button', { name: 'lunes 14 de diciembre, con salidas' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', {
        name: 'miércoles 16 de diciembre, 2 reservas, con salidas completas',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'martes 15 de diciembre, 3 reservas, con salidas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'lunes 7 de diciembre, 1 reserva' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mes siguiente' }))
    await waitFor(() => expect(ranges).toEqual(['2026-12-10 2026-12-31', '2027-01-01 2027-01-31']))

    // "Hoy" comes back to this month even though today is still the chosen day.
    await user.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(screen.getByText('diciembre de 2026')).toBeVisible()
  })

  it('moves the day with the arrow keys', async () => {
    server.use(...emptyDoorToDoor, ...asAdmin)
    const user = userEvent.setup()
    const { router } = renderApp('/admin/puerta-a-puerta?fecha=2026-12-31')

    await user.click(await screen.findByRole('button', { name: 'jueves 31 de diciembre' }))
    await user.keyboard('{ArrowRight}')

    expect(router.state.location.search).toBe('?fecha=2027-01-01&estado=CONFIRMED')
    expect(await screen.findByText('enero de 2027')).toBeVisible()
    expect(screen.getByRole('button', { name: 'viernes 1 de enero' })).toHaveFocus()
  })
})

describe('cancelling a door-to-door booking', () => {
  it('asks first, warns about the refund and moves it to the cancelled ones', async () => {
    freezeToday()
    let sentBody: unknown
    let current = doorToDoorBooking()
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () => HttpResponse.json([current])),
      http.patch(`${API}/admin/door-to-door-bookings/1`, async ({ request }) => {
        sentBody = await request.json()
        current = doorToDoorBooking({ status: 'CANCELLED' })
        return HttpResponse.json(current)
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    await user.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    expect(screen.getByText(/arreglá la devolución con el cliente/)).toBeInTheDocument()
    expect(sentBody).toBeUndefined()
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Reserva cancelada')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Canceladas 1' }))
    expect(await screen.findByRole('article')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar reserva' })).not.toBeInTheDocument()
    expect(sentBody).toEqual({ status: 'CANCELLED' })
  })

  it('does not mention a refund when nothing was paid, and shows backend errors', async () => {
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () =>
        HttpResponse.json([doorToDoorBooking({ status: 'PENDING_PAYMENT' })]),
      ),
      http.patch(`${API}/admin/door-to-door-bookings/1`, () =>
        problem(422, 'La salida ya partió: no se puede cancelar.'),
      ),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=PENDING_PAYMENT')

    await user.click(await screen.findByRole('button', { name: 'Cancelar reserva' }))
    expect(screen.queryByText(/devolución/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('La salida ya partió')
  })

  it('is not offered once the departure has left', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 14, 12))
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () =>
        HttpResponse.json([doorToDoorBooking()]),
      ),
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({ date: '2026-12-14', slots: [agendaSlot()], exclusiveTrips: [] }),
      ),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')

    expect(await screen.findByRole('article')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar reserva' })).not.toBeInTheDocument()
  })
})

describe('recording a payment', () => {
  const unpaid = {
    status: 'PENDING_PAYMENT',
    paymentDueAt: new Date(2026, 11, 11, 12).toISOString(),
  } as const

  it('asks how it was paid, confirms the booking and refreshes the day', async () => {
    freezeToday()
    let sentBody: unknown
    let current = doorToDoorBooking(unpaid)
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () => HttpResponse.json([current])),
      http.post(`${API}/admin/bookings/1/payments`, async ({ request }) => {
        sentBody = await request.json()
        current = doorToDoorBooking()
        return HttpResponse.json({}, { status: 201 })
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=PENDING_PAYMENT')

    expect(
      await screen.findByText(/hasta las 12:00 del 11\/12\/2026 para pagar/),
    ).toHaveTextContent(/30\.000/)
    await user.click(screen.getByRole('button', { name: 'Registrar cobro' }))
    const dialog = await screen.findByRole('dialog', { name: 'Registrar cobro' })
    expect(within(dialog).getByText(/30\.000/)).toBeInTheDocument()

    // Nothing is chosen for them.
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cobro' }))
    expect(await within(dialog).findByText('Elegí cómo pagó el cliente')).toBeInTheDocument()
    expect(sentBody).toBeUndefined()

    await user.click(within(dialog).getByRole('radio', { name: 'Transferencia' }))
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cobro' }))

    expect(await screen.findByText('Cobro registrado')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Confirmadas 1' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sentBody).toEqual({ method: 'TRANSFER' })
  })

  it('keeps the dialog open with the error of the backend', async () => {
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () =>
        HttpResponse.json([doorToDoorBooking(unpaid)]),
      ),
      http.post(`${API}/admin/bookings/1/payments`, () =>
        problem(422, 'Se venció el tiempo para pagar. Hacé una nueva reserva.'),
      ),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=PENDING_PAYMENT')

    await user.click(await screen.findByRole('button', { name: 'Registrar cobro' }))
    const dialog = await screen.findByRole('dialog', { name: 'Registrar cobro' })
    await user.click(within(dialog).getByRole('radio', { name: 'Efectivo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cobro' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Se venció el tiempo')
  })

  it('is offered only while the payment is pending, on exclusive trips too', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([
          trip({ status: 'PENDING_PAYMENT', quotedPrice: 90000 }),
          trip({ id: 6, bookingId: 60, status: 'CONFIRMED', quotedPrice: 90000 }),
        ]),
      ),
      ...asAdmin,
    )
    renderApp('/admin/exclusivos?estado=todos')

    expect(await screen.findAllByRole('article')).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Registrar cobro' })).toHaveLength(1)
  })
})

describe('refunding a payment', () => {
  const TO_REFUND: BookingPayment = { status: 'TO_REFUND', online: true, refundable: true }
  const REFUNDED: BookingPayment = { status: 'REFUNDED', online: true, refundable: false }

  it('asks first, gives the whole amount back and shows it as refunded', async () => {
    let requests = 0
    let current = doorToDoorBooking({ status: 'EXPIRED', payment: TO_REFUND })
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, () => HttpResponse.json([current])),
      http.post(`${API}/admin/bookings/1/refunds`, () => {
        requests += 1
        current = { ...current, payment: REFUNDED }
        return HttpResponse.json({ paymentStatus: 'REFUNDED' }, { status: 201 })
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=todos')

    expect(await screen.findByText('Para devolver')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Devolver el dinero' }))
    expect(screen.getByText(/¿Devolverle \$\s?30\.000 a Ana Pérez\?/)).toBeInTheDocument()
    expect(requests).toBe(0)
    await user.dblClick(screen.getByRole('button', { name: 'Sí, devolver' }))

    expect(await screen.findByText(/ya devolvió el total/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Para devolver')).not.toBeInTheDocument())
    expect(within(screen.getByRole('article')).getByText('Dinero devuelto')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Devolver el dinero' })).not.toBeInTheDocument()
    expect(requests).toBe(1)
  })

  it('says when Mercado Pago is still on it, and shows why it was refused', async () => {
    let isRefused = true
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([
          trip(
            { status: 'CANCELLED', quotedPrice: 90000 },
            { status: 'APPROVED', online: true, refundable: true },
          ),
        ]),
      ),
      http.post(`${API}/admin/bookings/50/refunds`, () =>
        isRefused
          ? problem(409, 'Mercado Pago no aceptó la devolución.')
          : HttpResponse.json({ paymentStatus: 'APPROVED' }, { status: 201 }),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos?estado=CANCELLED')

    await user.click(await screen.findByRole('button', { name: 'Devolver el dinero' }))
    await user.click(screen.getByRole('button', { name: 'Sí, devolver' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no aceptó la devolución')

    isRefused = false
    await user.click(await screen.findByRole('button', { name: 'Devolver el dinero' }))
    await user.click(screen.getByRole('button', { name: 'Sí, devolver' }))
    expect(await screen.findByText('Devolución pedida')).toBeInTheDocument()
  })

  it('is not offered on money collected by hand, and warns about a disputed payment', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([
          trip(
            { status: 'CANCELLED', quotedPrice: 90000 },
            { status: 'APPROVED', online: false, refundable: false },
          ),
          trip(
            { id: 6, bookingId: 60, status: 'CONFIRMED', quotedPrice: 90000 },
            { status: 'DISPUTED', online: true, refundable: false },
          ),
        ]),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos?estado=todos')

    expect(await screen.findByText('Pago desconocido')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Devolver el dinero' })).not.toBeInTheDocument()
    // Cancelling something paid online says how to give the money back afterwards.
    await user.click(screen.getByRole('button', { name: 'Cancelar viaje' }))
    expect(screen.getByText(/usá «Devolver el dinero» en la misma reserva/)).toBeInTheDocument()
  })
})

describe('admin departures of the day', () => {
  async function openDepartures() {
    const user = userEvent.setup()
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14')
    await user.click(await screen.findByRole('button', { name: 'Salidas del día' }))
    return {
      user,
      dialog: await screen.findByRole('dialog', { name: 'Salidas del lunes 14/12/2026' }),
    }
  }

  it('opens in a modal with the departures of the chosen day and closes', async () => {
    const dates: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/agenda`, ({ request }) => {
        const date = new URL(request.url).searchParams.get('date')
        dates.push(date)
        return HttpResponse.json({ date, slots: [agendaSlot()], exclusiveTrips: [] })
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const { user, dialog } = await openDepartures()

    const departure = await within(dialog).findByRole('region', { name: '03:00 · Rojas a Capital' })
    expect(within(departure).getByText('2 de 4 lugares')).toBeInTheDocument()
    expect(new Set(dates)).toEqual(new Set(['2026-12-14']))

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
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
      ...emptyDoorToDoor,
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
      ...emptyDoorToDoor,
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
    server.use(
      parcelSearch(() => [current]),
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
    const price = await within(card).findByDisplayValue('6.000')
    expect(within(card).getByText(/Precio base: \$\s?6\.000/)).toBeInTheDocument()
    await user.clear(price)
    await user.click(within(card).getByRole('button', { name: 'Enviar cotización' }))
    expect(await within(card).findByText(/Indicá un precio mayor a cero/)).toBeInTheDocument()

    await user.type(within(card).getByLabelText('Precio'), '8000,50')
    await user.click(within(card).getByRole('button', { name: 'Enviar cotización' }))

    // It leaves "Solicitados": a toast says where it went.
    expect(await screen.findByText('Cotización guardada')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Cotizados 1' })).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(quoteBody).toEqual({ price: 8000.5 })
  })

  it('marks a confirmed parcel as picked up and shows backend errors', async () => {
    server.use(
      parcelSearch(() => [parcel({ status: 'CONFIRMED', quotedPrice: 8000 })]),
      http.patch(`${API}/admin/parcels/7`, () =>
        problem(422, 'Solo se puede retirar un pedido confirmado.'),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes')

    await user.click(await screen.findByRole('button', { name: 'Todos 1' }))
    await user.click(await screen.findByRole('button', { name: 'Marcar retirado' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Solo se puede retirar un pedido confirmado.',
    )
  })

  const juan: AdminParcel = {
    ...parcel({ id: 8, bookingId: 80, bookingCode: '77QWERTY', status: 'PICKED_UP' }),
    customer: { name: 'Juan Gómez', phone: '11 5555 6666', email: null },
  }

  it('counts every status, keeps the tab in the URL and searches across them', async () => {
    server.use(
      parcelSearch(() => [parcel(), juan]),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/paquetes?estado=PICKED_UP')

    expect(await screen.findByRole('article', { name: 'Envío de Juan Gómez' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'En viaje 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Confirmados 0' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Todos 2' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Buscar'), '33ym')
    expect(await screen.findByText('Hay coincidencias en otros estados.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Solicitados 1' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver en todos' }))
    expect(await screen.findByRole('article', { name: 'Envío de Ana Pérez' })).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: /Juan/ })).not.toBeInTheDocument()
    expect(router.state.location.search).toBe('?estado=todos')
  })

  it('asks for a range of dates, back on the first page and also from a link', async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      ...parcel({ id: index + 1, bookingCode: `CODE${1000 + index}`, date: '2026-12-14' }),
      customer: { ...ana, name: `Cliente ${index + 1}` },
    }))
    const late = {
      ...parcel({ id: 90, bookingCode: 'LATE9999', date: '2026-12-20' }),
      customer: { ...ana, name: 'Beto' },
    }
    const searches: ParcelSearch[] = []
    server.use(
      parcelSearch(
        () => [...many, late],
        (search) => searches.push(search),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/paquetes?hasta=2026-12-31&pagina=2')

    expect(await screen.findByText('21–26 de 26')).toBeInTheDocument()
    expect(screen.getByLabelText('Hasta')).toHaveValue('31/12/2026')

    await user.type(screen.getByLabelText('Desde'), '15/12/2026')
    expect(await screen.findByRole('button', { name: 'Solicitados 1' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Envío de Beto' })).toBeInTheDocument()
    expect(searches.at(-1)).toMatchObject({ from: '2026-12-15', to: '2026-12-31', page: 0 })
    expect(router.state.location.search).toBe('?hasta=2026-12-31&desde=2026-12-15')

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(await screen.findByRole('button', { name: 'Solicitados 26' })).toBeInTheDocument()
    expect(searches.at(-1)).toMatchObject({ from: null, to: null })
  })

  it('does not send a range that ends before it starts', async () => {
    const searches: ParcelSearch[] = []
    server.use(
      parcelSearch(
        () => [parcel()],
        (search) => searches.push(search),
      ),
      ...asAdmin,
    )
    renderApp('/admin/paquetes?desde=2026-12-20&hasta=2026-12-10')

    expect(await screen.findByText('Es anterior a «Desde»')).toBeInTheDocument()
    expect(await screen.findByRole('article', { name: 'Envío de Ana Pérez' })).toBeInTheDocument()
    expect(searches).toEqual([
      { text: '', status: 'REQUESTED', from: null, to: null, page: 0, size: 20 },
    ])
  })

  it('cancels a confirmed parcel after confirming, but not a picked up one', async () => {
    let status: Parcel['status'] = 'CONFIRMED'
    const bodies: unknown[] = []
    server.use(
      parcelSearch(() => [parcel({ status, quotedPrice: 8000 })]),
      http.patch(`${API}/admin/parcels/7`, async ({ request }) => {
        bodies.push(await request.json())
        status = 'CANCELLED'
        return HttpResponse.json(parcel({ status, quotedPrice: 8000 }))
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes?estado=CONFIRMED')

    await user.click(await screen.findByRole('button', { name: 'Cancelar envío' }))
    expect(screen.getByText(/no le llega ningún mensaje/)).toBeInTheDocument()
    expect(bodies).toEqual([])
    await user.dblClick(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByText('Envío cancelado')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Cancelados 1' })).toBeInTheDocument()
    expect(bodies).toEqual([{ status: 'CANCELLED' }])
  })

  it('goes page by page, and back to the first one when searching', async () => {
    const many = Array.from({ length: 45 }, (_, index) => ({
      ...parcel({ id: index + 1, bookingId: index + 1, bookingCode: `CODE${1000 + index}` }),
      customer: { ...ana, name: `Cliente ${index + 1}` },
    }))
    const searches: ParcelSearch[] = []
    server.use(
      parcelSearch(
        () => many,
        (search) => searches.push(search),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/paquetes')

    const pages = await screen.findByRole('navigation', { name: 'Páginas' })
    expect(within(pages).getByText('1–20 de 45')).toBeInTheDocument()
    expect(within(pages).getByRole('button', { name: 'Anterior' })).toBeDisabled()
    expect(screen.getAllByRole('article')).toHaveLength(20)

    await user.click(within(pages).getByRole('button', { name: 'Siguiente' }))
    expect(await screen.findByText('21–40 de 45')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?estado=REQUESTED&pagina=2')

    searches.length = 0
    // All the keys in one go: the pause that starts the search only counts real time, and a slow machine
    // could take longer than that between two keys.
    const searchField = screen.getByLabelText('Buscar')
    for (let typed = 1; typed <= 'cliente 45'.length; typed++) {
      fireEvent.change(searchField, { target: { value: 'cliente 45'.slice(0, typed) } })
    }
    expect(await screen.findByRole('article', { name: 'Envío de Cliente 45' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
    expect(router.state.location.search).toBe('?estado=REQUESTED')
    // It waits for the last key instead of asking on each one.
    expect(searches.filter(({ text }) => text !== '')).toEqual([
      { text: 'cliente 45', status: 'REQUESTED', from: null, to: null, page: 0, size: 20 },
    ])
  })

  it('shows a table on wide screens, with the quote form and the details in the row', async () => {
    showWideScreen()
    server.use(
      parcelSearch(() => [parcel(), juan]),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes?estado=todos')

    const table = await screen.findByRole('table', { name: 'Paquetes' })
    expect(within(table).getByRole('button', { name: 'Marcar entregado' })).toBeInTheDocument()
    expect(within(table).queryByLabelText('Precio')).not.toBeInTheDocument()

    await user.click(within(table).getByRole('button', { name: 'Cotizar' }))
    await waitFor(() => expect(within(table).getByLabelText('Precio')).toHaveValue('6.000'))
    expect(within(table).getByLabelText('Precio')).toHaveFocus()
    expect(within(table).getByRole('button', { name: 'Rechazar pedido' })).toBeInTheDocument()

    const toggle = within(table).getByRole('button', { name: 'Detalle de Ana Pérez' })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(within(table).queryByLabelText('Precio')).not.toBeInTheDocument()

    await user.click(toggle)
    expect(within(table).getByRole('link', { name: 'Foto 1 del paquete' })).toBeInTheDocument()
    expect(within(table).getByText('Recibe:')).toBeInTheDocument()
  })
})

describe('admin exclusive trips', () => {
  it('lists the confirmed trips by default with their fixed price, without quoting', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([trip({ status: 'CONFIRMED', quotedPrice: 90000 })]),
      ),
      ...asAdmin,
    )
    renderApp('/admin/exclusivos')

    const card = await screen.findByRole('article', { name: 'Viaje exclusivo de Ana Pérez' })
    expect(within(card).getByText(/\$\s?90\.000/)).toBeInTheDocument()
    expect(within(card).queryByLabelText('Precio')).not.toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Cancelar viaje' })).toBeInTheDocument()
    expect(within(card).getByText('Origen').nextSibling).toHaveTextContent('San Martín 123')
    expect(within(card).getByText('Destino').nextSibling).toHaveTextContent('Ezeiza')
    // The statuses of the old quoted trips only show up when there is one.
    expect(screen.getByRole('button', { name: 'Confirmados 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByRole('button', { name: /^Solicitados/ })).not.toBeInTheDocument()
  })

  it('completes a confirmed trip', async () => {
    let statusBody: unknown
    let current = trip({ status: 'CONFIRMED', agreedTime: '09:00:00', quotedPrice: 90000 })
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([current])),
      http.patch(`${API}/admin/exclusive-trips/5`, async ({ request }) => {
        statusBody = await request.json()
        current = trip({ status: 'COMPLETED' })
        return HttpResponse.json(current)
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    expect(await screen.findByText(/09:00 \(pidió 08:30\)/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Marcar completado' }))

    expect(await screen.findByText('Viaje completado')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Completados 1' })).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(statusBody).toEqual({ status: 'COMPLETED' })
  })

  it('asks before cancelling a trip and shows backend errors', async () => {
    const requests: unknown[] = []
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([trip({ status: 'CONFIRMED', quotedPrice: 90000 })]),
      ),
      http.patch(`${API}/admin/exclusive-trips/5`, async ({ request }) => {
        requests.push(await request.json())
        return problem(422, 'El viaje ya no se puede cancelar.')
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    await user.click(await screen.findByRole('button', { name: 'Cancelar viaje' }))
    expect(requests).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El viaje ya no se puede cancelar.')
    expect(requests).toEqual([{ status: 'CANCELLED' }])
  })

  it('shows the old requests in their own tab, only to reject them', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([trip()])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    await user.click(await screen.findByRole('button', { name: 'Solicitados 1' }))
    const card = await screen.findByRole('article', { name: 'Viaje exclusivo de Ana Pérez' })
    expect(within(card).getByRole('button', { name: 'Rechazar pedido' })).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Marcar completado' })).toBeNull()
  })
})

describe('admin exclusive trips filters', () => {
  const onDay = (id: number, name: string, date: string): AdminExclusiveTrip => {
    const item = trip({ id, status: 'CONFIRMED', date })
    return { ...item, customer: { ...item.customer, name } }
  }

  it('filters by dates, both included, and clears search and dates together', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([
          onDay(5, 'Ana', '2026-12-14'),
          onDay(6, 'Beto', '2026-12-20'),
          onDay(7, 'Caro', '2026-12-28'),
        ]),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    expect(await screen.findByRole('button', { name: 'Confirmados 3' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Limpiar filtros' })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Desde'), '20/12/2026')
    expect(await screen.findByRole('button', { name: 'Confirmados 2' })).toBeInTheDocument()
    await user.type(screen.getByLabelText('Hasta'), '20/12/2026')
    expect(await screen.findByRole('button', { name: 'Confirmados 1' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Viaje exclusivo de Beto' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Buscar'), 'nadie')
    expect(await screen.findByText('Ningún resultado con estos filtros.')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0]!)
    expect(await screen.findByRole('button', { name: 'Confirmados 3' })).toBeInTheDocument()
    expect(screen.getByLabelText('Desde')).toHaveValue('')
    expect(screen.getByLabelText('Buscar')).toHaveValue('')
  })

  it('warns about a range that ends before it starts, without hiding the trips', async () => {
    server.use(
      http.get(`${API}/admin/exclusive-trips`, () =>
        HttpResponse.json([onDay(5, 'Ana', '2026-12-14')]),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/exclusivos')

    await user.type(await screen.findByLabelText('Desde'), '20/12/2026')
    await user.type(screen.getByLabelText('Hasta'), '10/12/2026')

    expect(await screen.findByText('Es anterior a «Desde»')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Confirmados 1' })).toBeInTheDocument()
  })
})

describe('admin navigation', () => {
  it('moves between the sections from the menu', async () => {
    server.use(
      emptyDashboard,
      parcelSearch(() => []),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const nav = await screen.findByRole('navigation', { name: 'Panel de administración' })
    expect(within(nav).getByRole('link', { name: 'Inicio' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(await within(nav).findByRole('link', { name: 'Paquetes' }))

    expect(await screen.findByText('Todavía no hay paquetes.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/paquetes')
  })
})
