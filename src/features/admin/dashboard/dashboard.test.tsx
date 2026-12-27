import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, onTestFinished } from 'vitest'
import {
  admin,
  API,
  emptyDashboard,
  emptyDoorToDoor,
  loggedInAs,
  problem,
  quietDashboard,
} from '../../../test/handlers'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import { pendingTasks } from './pendingTasks'
import type { Dashboard, DashboardDeparture } from './types'

const departure = (
  id: number,
  departureTime: string,
  bookedSeats: number,
  status: 'ACTIVE' | 'CANCELLED' = 'ACTIVE',
): DashboardDeparture => ({
  offeringCode: 'DOOR_TO_DOOR',
  offeringName: 'Puerta a puerta',
  slot: {
    id,
    date: '2026-12-14',
    departureTime,
    route: 'Rojas a Capital',
    capacity: 4,
    bookedSeats,
    status,
  },
})

const busy: Dashboard = {
  date: '2026-12-14',
  today: {
    departureCount: 3,
    confirmedPassengers: 6,
    departures: [
      departure(10, '03:00:00', 2),
      departure(11, '16:00:00', 4),
      departure(12, '20:00:00', 0, 'CANCELLED'),
    ],
    exclusiveTrips: [
      {
        id: 5,
        departureTime: '08:30:00',
        passengers: 1,
        originAddress: 'San Martín 123',
        destinationAddress: 'Ezeiza',
      },
    ],
  },
  pending: {
    parcelsToQuote: 2,
    doorToDoorPayments: 1,
    firstDoorToDoorPaymentDate: '2026-12-16',
    exclusiveTripPayments: 1,
    doorToDoorRefunds: 0,
    firstDoorToDoorRefundDate: null,
    exclusiveTripRefunds: 0,
    doorToDoorCancelledPaid: 0,
    firstDoorToDoorCancelledPaidDate: null,
    exclusiveTripCancelledPaid: 0,
    lateParcelPickups: 1,
    lateParcelDeliveries: 0,
    unfinishedTrips: 1,
    tripsToReview: 0,
    directPayments: [],
    paymentAccountToReconnect: false,
    offeringsWithoutRate: [{ id: 2, name: 'Paquetería' }],
  },
}

const dashboardIs = (dashboard: Dashboard) =>
  http.get(`${API}/admin/dashboard`, () => HttpResponse.json(dashboard))

describe('admin home', () => {
  it('greets the admin and links every number to its section, already filtered', async () => {
    server.use(loggedInAs(admin), dashboardIs(busy))
    renderApp('/admin')

    expect(await screen.findByRole('heading', { name: 'Hola, Carlos', level: 1 })).toBeVisible()
    expect(await screen.findByText('lunes 14/12/2026')).toBeVisible()
    expect(screen.getByText(/Este es el resumen de tu operación de hoy/)).toBeVisible()

    const metrics = within(await screen.findByRole('list', { name: 'Indicadores' }))
    expect(
      metrics.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Hoy 3 Salidas de hoy', '/admin/puerta-a-puerta?fecha=2026-12-14&estado=todos'],
      ['Hoy 6 Pasajeros confirmados', '/admin/puerta-a-puerta?fecha=2026-12-14&estado=CONFIRMED'],
      ['Acumulado 2 Paquetes sin cotizar', '/admin/paquetes?estado=REQUESTED'],
      [
        'Acumulado 2 Pagos pendientes',
        '/admin/puerta-a-puerta?fecha=2026-12-16&estado=PENDING_PAYMENT',
      ],
    ])
  })

  it('lists the departures of today by time, with the exclusive trip among them', async () => {
    server.use(loggedInAs(admin), dashboardIs(busy))
    renderApp('/admin')

    const card = await screen.findByRole('region', { name: 'Salidas de hoy' })
    const rows = within(card).getAllByRole('link')
    expect(rows.map((row) => row.textContent?.slice(0, 5))).toEqual([
      '03:00',
      '08:30',
      '16:00',
      '20:00',
    ])
    expect(rows[0]).toHaveTextContent('2 de 4 lugares')
    expect(rows[0]).toHaveAttribute(
      'href',
      '/admin/puerta-a-puerta?fecha=2026-12-14&estado=todos#salida-10',
    )
    expect(rows[1]).toHaveTextContent('San Martín 123 → Ezeiza')
    expect(rows[1]).toHaveTextContent('1 pasajero')
    expect(rows[2]).toHaveTextContent('Completa')
    expect(rows[3]).toHaveTextContent('Cancelada')
  })

  it('takes to the unfinished trips up to yesterday, and to the service without price', async () => {
    server.use(
      loggedInAs(admin),
      dashboardIs(busy),
      http.get(`${API}/admin/exclusive-trips`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const card = await screen.findByRole('region', { name: 'Requieren tu atención' })
    expect(within(card).getAllByRole('link')).toHaveLength(6)
    expect(
      within(card).getByRole('link', { name: /Paquetería: falta un precio vigente/ }),
    ).toHaveAttribute('href', '/admin/configuracion/tarifas?servicio=2')

    await user.click(within(card).getByRole('link', { name: /1 viaje exclusivo sin marcar/ }))
    expect(await screen.findByLabelText('Hasta')).toHaveValue('13/12/2026')

    // Changing the status keeps the dates; clearing them takes them out of the URL.
    await user.click(await screen.findByRole('button', { name: /^Todos/ }))
    expect(router.state.location.search).toBe('?estado=todos&hasta=2026-12-13')
    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0])
    await waitFor(() => expect(router.state.location.search).toBe('?estado=todos'))
  })

  it('says it is all done when there is nothing pending, nor departures', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    renderApp('/admin')

    expect(await screen.findByText('Está todo al día.')).toBeVisible()
    expect(screen.getByText('Hoy no hay salidas.')).toBeVisible()
  })

  it('shows the error and tries again', async () => {
    let fails = true
    server.use(
      loggedInAs(admin),
      http.get(`${API}/admin/dashboard`, () =>
        fails ? problem(422, 'No disponible.') : HttpResponse.json(quietDashboard),
      ),
    )
    const user = userEvent.setup()
    renderApp('/admin')

    expect(await screen.findByRole('alert')).toHaveTextContent('No disponible.')
    fails = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Está todo al día.')).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('scrolls to the departure of the link', async () => {
    const scrolled: string[] = []
    const original = Element.prototype.scrollIntoView
    onTestFinished(() => {
      Element.prototype.scrollIntoView = original
    })
    Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
      scrolled.push(this.id)
    }
    server.use(
      loggedInAs(admin),
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: busy.today.departures.map((item) => ({
            ...item,
            passengers: [],
            parcels: [],
            parcelsClosed: false,
          })),
          exclusiveTrips: [],
        }),
      ),
      ...emptyDoorToDoor,
    )
    renderApp('/admin/puerta-a-puerta?fecha=2026-12-14&estado=todos#salida-11')

    await waitFor(() => expect(scrolled.at(-1)).toBe('salida-11'))
  })
})

const NOW = new Date('2026-12-14T12:00:00Z')

describe('pendingTasks', () => {
  it('puts first the direct payments about to expire, each with its list', () => {
    const payment = {
      bookingId: 1,
      offeringCode: 'DOOR_TO_DOOR',
      date: '2026-12-16',
      customerName: 'Ana López',
      amount: 30000,
      method: 'TRANSFER' as const,
      dueAt: '2026-12-14T14:00:00Z',
    }
    const directPayments = [
      payment,
      { ...payment, bookingId: 2, offeringCode: 'EXCLUSIVE', method: null },
      { ...payment, bookingId: 3, dueAt: '2026-12-14T16:00:00Z' },
    ]
    const pending = { ...quietDashboard.pending, directPayments }
    const [first, trip, ...others] = pendingTasks({ ...quietDashboard, pending }, NOW, true)
    expect(others).toEqual([])
    expect(first.title).toMatch(/^Ana López: \$\s?30\.000 sin registrar$/)
    expect(first.description).toMatch(/^Transferencia\. Vence a las \d\d:\d\d/)
    expect(first.to).toBe('/admin/puerta-a-puerta?fecha=2026-12-16&estado=PENDING_PAYMENT')
    expect(trip.description).toMatch(/^Vence a las/)
    expect(trip.to).toBe('/admin/exclusivos?estado=PENDING_PAYMENT')
  })

  it('is empty when the backend counted nothing', () => {
    expect(pendingTasks(quietDashboard, NOW, true)).toEqual([])
  })

  it('puts the money to give back first, with a link to its day', () => {
    const pending = {
      ...busy.pending,
      doorToDoorRefunds: 2,
      firstDoorToDoorRefundDate: '2026-12-15',
      exclusiveTripRefunds: 1,
    }
    const [doorToDoor, trips] = pendingTasks({ ...busy, pending }, NOW, true)
    expect(doorToDoor.title).toBe('2 pagos para devolver')
    expect(doorToDoor.description).toContain('el primero del 15/12/2026')
    expect(doorToDoor.to).toBe('/admin/puerta-a-puerta?fecha=2026-12-15&estado=todos')
    expect(trips.title).toBe('1 pago de viaje exclusivo para devolver')
    expect(trips.to).toBe('/admin/exclusivos?estado=todos')
  })

  it('reminds of the cancelled bookings paid online, with a link to the button that refunds', () => {
    const pending = {
      ...quietDashboard.pending,
      doorToDoorCancelledPaid: 1,
      firstDoorToDoorCancelledPaidDate: '2026-12-25',
      exclusiveTripCancelledPaid: 2,
    }
    const [doorToDoor, trips, ...others] = pendingTasks({ ...quietDashboard, pending }, NOW, true)
    expect(others).toEqual([])
    expect(doorToDoor.title).toBe('1 reserva cancelada sin devolver el dinero')
    expect(doorToDoor.description).toContain('la primera del 25/12/2026')
    expect(doorToDoor.to).toBe('/admin/puerta-a-puerta?fecha=2026-12-25&estado=CANCELLED')
    expect(trips.title).toBe('2 viajes exclusivos cancelados sin devolver el dinero')
    expect(trips.to).toBe('/admin/exclusivos?estado=CANCELLED')
  })

  it('leaves out for an operator what only an administrator can solve', () => {
    const pending = {
      ...quietDashboard.pending,
      doorToDoorRefunds: 1,
      exclusiveTripRefunds: 1,
      doorToDoorCancelledPaid: 1,
      exclusiveTripCancelledPaid: 1,
      paymentAccountToReconnect: true,
      offeringsWithoutRate: [{ id: 1, name: 'Puerta a puerta' }],
      parcelsToQuote: 1,
    }
    expect(pendingTasks({ ...quietDashboard, pending }, NOW, false).map(({ key }) => key)).toEqual([
      'parcels-to-quote',
    ])
  })

  it('leads to the settings when the account of Mercado Pago stopped working', () => {
    const pending = { ...quietDashboard.pending, paymentAccountToReconnect: true }
    const tasks = pendingTasks({ ...quietDashboard, pending }, NOW, true)
    expect(tasks.map(({ key, to }) => [key, to])).toEqual([
      ['payment-account', '/admin/configuracion/pagos'],
    ])
    expect(pendingTasks(quietDashboard, NOW, true)).toEqual([])
  })

  it('uses singular and plural', () => {
    const titles = pendingTasks(busy, NOW, true).map(({ title }) => title)
    expect(titles).toContain('2 paquetes sin cotizar')
    expect(titles).toContain('1 paquete sin marcar como retirado')
    expect(titles).toContain('1 reserva con pago pendiente')
  })
})
