import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, admin, csrfHandler, emptyDoorToDoor, loggedInAs, problem } from '../../test/handlers'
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
  DoorToDoorBooking,
  ParcelSearch,
} from './types'

const ana = { name: 'Ana Pérez', phone: '2474 111222', email: null }

function parcel(overrides: Partial<Parcel> = {}): AdminParcel {
  return {
    customer: ana,
    parcel: {
      id: 7,
      bookingId: 70,
      bookingCode: '33YMZCEX',
      status: 'REQUESTED',
      type: 'SHIPMENT',
      date: '2026-12-14',
      departureTime: '03:00:00',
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

function trip(overrides: Partial<ExclusiveTrip> = {}): AdminExclusiveTrip {
  return {
    customer: ana,
    trip: {
      id: 5,
      bookingId: 50,
      bookingCode: '44ABCDEF',
      status: 'REQUESTED',
      date: '2026-12-15',
      requestedTime: '08:30:00',
      agreedTime: null,
      direction: 'OUTBOUND',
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
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    offeringName: 'Puerta a puerta',
    originAddress: 'San Martín 123',
    destinationAddress: 'Aeroparque',
    flightCode: 'AR1234',
    ...overrides,
  }
}

const parcelOffering = { id: 2, code: 'PARCEL', name: 'Paquetería', pricingMode: 'QUOTED' }

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([parcelOffering])),
  http.get(`${PUBLIC}/offerings/2/rates`, () =>
    HttpResponse.json([
      { variant: 'MEDIUM', amount: 6000, currency: 'ARS', validFrom: '2026-12-01' },
      { variant: 'SMALL', amount: 3000, currency: 'ARS', validFrom: '2026-12-01' },
    ]),
  ),
]

describe('admin door to door', () => {
  it('shows the confirmed bookings of the day from the URL and changes day with the calendar', async () => {
    const requests: string[] = []
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, ({ request }) => {
        const params = new URL(request.url).searchParams
        requests.push(`${params.get('date')} ${params.get('status')}`)
        return HttpResponse.json(params.get('date') === '2026-12-14' ? [doorToDoorBooking()] : [])
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-14')

    expect(await screen.findByRole('heading', { name: 'Puerta a puerta', level: 1 })).toBeVisible()
    expect(screen.getByRole('button', { name: 'lunes 14 de diciembre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByLabelText('Estado')).toHaveValue('CONFIRMED')
    const booking = await screen.findByRole('article', {
      name: '03:00 · Rojas a Capital · Ana Pérez',
    })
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
    expect(requests).toEqual(['2026-12-14 CONFIRMED', '2026-12-15 CONFIRMED'])
  })

  it('filters by status and asks for every status with "Todos"', async () => {
    const statuses: (string | null)[] = []
    server.use(
      http.get(`${API}/admin/door-to-door-bookings`, ({ request }) => {
        const status = new URL(request.url).searchParams.get('status')
        statuses.push(status)
        return HttpResponse.json(
          status === 'CANCELLED' ? [doorToDoorBooking({ status: 'CANCELLED' })] : [],
        )
      }),
      ...emptyDoorToDoor,
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin?fecha=2026-12-14')

    await user.selectOptions(await screen.findByLabelText('Estado'), 'Cancelada')
    const booking = await screen.findByRole('article')
    expect(within(booking).getByText('Cancelada')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Estado'), 'Todos')
    await waitFor(() => expect(statuses).toEqual(['CONFIRMED', 'CANCELLED', null]))
    expect(router.state.location.search).toBe('?fecha=2026-12-14&estado=todos')
  })

  it('ignores an unknown status in the URL and moves through months', async () => {
    server.use(...emptyDoorToDoor, ...asAdmin)
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14&estado=<script>')

    expect(await screen.findByLabelText('Estado')).toHaveValue('CONFIRMED')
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
    renderApp('/admin?fecha=2026-12-14')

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
    renderApp('/admin?fecha=2026-12-14')

    expect(await screen.findByRole('article', { name: /Ana Pérez/ })).toBeInTheDocument()
    expect(await screen.findByText(/No se pudo cargar la ocupación/)).toBeInTheDocument()
    expect(screen.queryByText(/lugares$/)).toHaveTextContent('2 lugares')
  })

  it('marks the days with bookings, past ones too, and the coming departures', async () => {
    freezeToday()
    const ranges: string[] = []
    server.use(
      http.get(`${PUBLIC}/offerings`, () =>
        HttpResponse.json([
          { id: 1, code: 'DOOR_TO_DOOR', name: 'Puerta a puerta', pricingMode: 'FIXED' },
        ]),
      ),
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
    renderApp('/admin')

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
    const { router } = renderApp('/admin?fecha=2026-12-31')

    await user.click(await screen.findByRole('button', { name: 'jueves 31 de diciembre' }))
    await user.keyboard('{ArrowRight}')

    expect(router.state.location.search).toBe('?fecha=2027-01-01&estado=CONFIRMED')
    expect(await screen.findByText('enero de 2027')).toBeVisible()
    expect(screen.getByRole('button', { name: 'viernes 1 de enero' })).toHaveFocus()
  })
})

describe('admin departures of the day', () => {
  async function openDepartures() {
    const user = userEvent.setup()
    renderApp('/admin?fecha=2026-12-14')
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

    // It leaves "Pedida": a toast says where it went.
    expect(await screen.findByText('Cotización guardada')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Cotizada 1' })).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: 'Confirmada 0' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Todos 2' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Buscar'), '33ym')
    expect(await screen.findByText('Hay coincidencias en otros estados.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pedida 1' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver en todos' }))
    expect(await screen.findByRole('article', { name: 'Envío de Ana Pérez' })).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: /Juan/ })).not.toBeInTheDocument()
    expect(router.state.location.search).toBe('?estado=todos')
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
    await user.type(screen.getByLabelText('Buscar'), 'cliente 45')
    expect(await screen.findByRole('article', { name: 'Envío de Cliente 45' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
    expect(router.state.location.search).toBe('?estado=REQUESTED')
    // It waits for the last key instead of asking on each one.
    expect(searches.filter(({ text }) => text !== '')).toEqual([
      { text: 'cliente 45', status: 'REQUESTED', page: 0, size: 20 },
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
    expect(screen.getByRole('button', { name: 'Confirmada 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByRole('button', { name: /^Pedida/ })).not.toBeInTheDocument()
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
    expect(await screen.findByRole('button', { name: 'Completada 1' })).toBeInTheDocument()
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

    await user.click(await screen.findByRole('button', { name: 'Pedida 1' }))
    const card = await screen.findByRole('article', { name: 'Viaje exclusivo de Ana Pérez' })
    expect(within(card).getByRole('button', { name: 'Rechazar pedido' })).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Marcar completado' })).toBeNull()
  })
})

describe('admin navigation', () => {
  it('moves between the sections from the menu', async () => {
    server.use(
      ...emptyDoorToDoor,
      parcelSearch(() => []),
      ...asAdmin,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const nav = await screen.findByRole('navigation', { name: 'Panel de administración' })
    expect(within(nav).getByRole('link', { name: 'Puerta a puerta' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(within(nav).getByRole('link', { name: 'Paquetes' }))

    expect(await screen.findByText('No hay paquetes.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/paquetes')
  })
})
