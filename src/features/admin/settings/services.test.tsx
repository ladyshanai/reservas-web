import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import {
  API,
  admin,
  adminOfferings,
  csrfHandler,
  emptyDashboard,
  emptyDoorToDoor,
  loggedInAs,
  problem,
  quietDashboard,
} from '../../../test/handlers'
import { parcelSearch } from '../../../test/parcelSearch'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'

const DISABLED = { status: 'DISABLED' } as const

const servicesAre = (changes: Parameters<typeof adminOfferings>[0]) =>
  http.get(`${API}/admin/offerings`, () => HttpResponse.json(adminOfferings(changes)))

const menuLinks = async () => {
  const nav = await screen.findByRole('navigation', { name: 'Panel de administración' })
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent)
}

describe('services tab', () => {
  it('closes a service, disables it once nothing is left, and takes its section out', async () => {
    let changes: Parameters<typeof adminOfferings>[0] = {
      EXCLUSIVE: { unfinishedBookings: 2 },
    }
    const sent: unknown[] = []
    server.use(
      loggedInAs(admin),
      csrfHandler,
      http.get(`${API}/admin/offerings`, () => HttpResponse.json(adminOfferings(changes))),
      http.patch(`${API}/admin/offerings/3`, async ({ request }) => {
        const body = (await request.json()) as { status: 'CLOSING' | 'DISABLED' }
        sent.push(body)
        changes = { EXCLUSIVE: { ...changes?.EXCLUSIVE, ...body } }
        return HttpResponse.json(adminOfferings(changes)[2])
      }),
    )
    const user = userEvent.setup()
    const { router, queryClient } = renderApp('/admin/configuracion')

    const card = await screen.findByRole('region', { name: 'Viaje exclusivo' })
    expect(router.state.location.pathname).toBe('/admin/configuracion/servicios')
    expect(within(card).getByText('Habilitado')).toBeVisible()
    expect(within(card).queryByRole('button', { name: 'Deshabilitar' })).not.toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Poner en cierre' }))
    expect(sent).toEqual([])
    await user.click(within(card).getByRole('button', { name: 'Sí, poner en cierre' }))
    expect(await within(card).findByText('En cierre')).toBeVisible()
    expect(within(card).getByText('Falta terminar: 2 reservas.')).toBeVisible()
    expect(within(card).queryByRole('button', { name: 'Deshabilitar' })).not.toBeInTheDocument()

    // The last ones finished; one of them was cancelled and its money kept.
    changes = { EXCLUSIVE: { status: 'CLOSING', cancelledAndPaid: 1 } }
    await queryClient.invalidateQueries()
    await user.click(await within(card).findByRole('button', { name: 'Deshabilitar' }))
    expect(
      within(card).getByText(/^Hay 1 reserva cancelada con el dinero sin devolver\. ¿Deshabilitar/),
    ).toBeVisible()
    expect(await menuLinks()).toContain('Exclusivos')
    await user.click(within(card).getByRole('button', { name: 'Sí, deshabilitar' }))

    expect(await within(card).findByRole('button', { name: 'Habilitar' })).toBeVisible()
    expect(await menuLinks()).not.toContain('Exclusivos')
    expect(sent).toEqual([{ status: 'CLOSING' }, { status: 'DISABLED' }])
  })

  it('describes a service for the website, or goes back to the general text', async () => {
    let description: string | null = null
    const sent: unknown[] = []
    server.use(
      loggedInAs(admin),
      csrfHandler,
      http.get(`${API}/admin/offerings`, () =>
        HttpResponse.json(adminOfferings({ EXCLUSIVE: { description } })),
      ),
      http.put(`${API}/admin/offerings/3/description`, async ({ request }) => {
        const body = (await request.json()) as { description: string }
        sent.push(body)
        description = body.description || null
        return HttpResponse.json(adminOfferings({ EXCLUSIVE: { description } })[2])
      }),
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/servicios')
    const card = within(await screen.findByRole('region', { name: 'Viaje exclusivo' }))
    expect(card.getByText(/^Un vehículo completo para vos/)).toBeVisible()

    await user.click(card.getByRole('button', { name: 'Editar descripción' }))
    const field = card.getByLabelText('Descripción en la web')
    expect(field).toHaveFocus()
    await user.type(field, 'Salís cuando{Enter}quieras.')
    await user.click(card.getByRole('button', { name: 'Guardar descripción' }))
    expect(await card.findByText('Salís cuando quieras.')).toBeVisible()

    await user.click(card.getByRole('button', { name: 'Editar descripción' }))
    await user.clear(card.getByLabelText('Descripción en la web'))
    await user.click(card.getByRole('button', { name: 'Guardar descripción' }))
    expect(await card.findByText(/^Un vehículo completo para vos/)).toBeVisible()
    expect(sent).toEqual([{ description: 'Salís cuando quieras.' }, { description: '' }])
  })

  it('asks the website again after enabling one, skipping what the browser remembers', async () => {
    let changes: Parameters<typeof adminOfferings>[0] = { EXCLUSIVE: DISABLED }
    const fetched = vi.spyOn(globalThis, 'fetch')
    server.use(
      loggedInAs(admin),
      csrfHandler,
      http.get(`${API}/admin/offerings`, () => HttpResponse.json(adminOfferings(changes))),
      http.patch(`${API}/admin/offerings/3`, () => {
        changes = {}
        return HttpResponse.json(adminOfferings()[2])
      }),
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/servicios')

    const card = await screen.findByRole('region', { name: 'Viaje exclusivo' })
    await user.click(within(card).getByRole('button', { name: 'Habilitar' }))

    expect(await screen.findByText('Servicio habilitado')).toBeVisible()
    await waitFor(() =>
      expect(fetched).toHaveBeenCalledWith(
        '/api/v1/public/companies/test-company',
        expect.objectContaining({ cache: 'reload' }),
      ),
    )
    expect(await menuLinks()).toContain('Exclusivos')
  })

  it('explains that parcels and door to door depend on each other', async () => {
    server.use(loggedInAs(admin))
    renderApp('/admin/configuracion/servicios')

    const doorToDoor = await screen.findByRole('region', { name: 'Puerta a puerta' })
    expect(within(doorToDoor).getByText(/primero deshabilitá «Paquetería»/)).toBeVisible()
    // Its description can always change; its state, not until then.
    expect(
      within(doorToDoor)
        .getAllByRole('button')
        .map(({ textContent }) => textContent),
    ).toEqual(['Editar descripción'])
  })

  it('changes the departures of the parcels only while they are disabled', async () => {
    let parcels: Parameters<typeof adminOfferings>[0] = {}
    let sentBody: unknown
    server.use(
      loggedInAs(admin),
      csrfHandler,
      http.get(`${API}/admin/offerings`, () => HttpResponse.json(adminOfferings(parcels))),
      http.put(`${API}/admin/offerings/2/departures`, async ({ request }) => {
        sentBody = await request.json()
        parcels = { PARCEL: { ...DISABLED, baseOfferingId: null } }
        return HttpResponse.json(adminOfferings(parcels)[0])
      }),
    )
    const user = userEvent.setup()
    const { queryClient } = renderApp('/admin/configuracion/servicios')

    const card = await screen.findByRole('region', { name: 'Paquetería' })
    expect(within(card).getByText(/viaja con «Puerta a puerta»/)).toBeVisible()
    expect(within(card).getByText(/primero hay que deshabilitarlo/)).toBeVisible()
    expect(within(card).queryByRole('button', { name: /salidas propias/ })).not.toBeInTheDocument()

    parcels = { PARCEL: DISABLED }
    await queryClient.invalidateQueries()
    await user.click(await within(card).findByRole('button', { name: 'Usar salidas propias' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, cambiar' }))

    expect(await within(card).findByText(/propias, con sus horarios/)).toBeVisible()
    expect(sentBody).toEqual({ shared: false })
  })

  it('does not name a service that is off when the parcels have their own departures', async () => {
    server.use(
      loggedInAs(admin),
      servicesAre({
        PARCEL: { ...DISABLED, baseOfferingId: null },
        DOOR_TO_DOOR: DISABLED,
      }),
    )
    renderApp('/admin/configuracion/servicios')

    const card = await screen.findByRole('region', { name: 'Paquetería' })
    expect(within(card).queryByText(/Puerta a puerta/)).not.toBeInTheDocument()
  })

  it('shows why the backend refused', async () => {
    server.use(
      loggedInAs(admin),
      csrfHandler,
      servicesAre({ EXCLUSIVE: { status: 'CLOSING' } }),
      http.patch(`${API}/admin/offerings/3`, () =>
        problem(409, 'El servicio todavía tiene reservas sin terminar o dinero para devolver.'),
      ),
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/servicios')

    const card = await screen.findByRole('region', { name: 'Viaje exclusivo' })
    await user.click(within(card).getByRole('button', { name: 'Deshabilitar' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, deshabilitar' }))

    expect(await within(card).findByRole('alert')).toHaveTextContent(/reservas sin terminar/)
  })
})

describe('panel of a company that only carries parcels', () => {
  const onlyParcels = servicesAre({
    PARCEL: { baseOfferingId: null, shareableOfferingId: 1 },
    DOOR_TO_DOOR: DISABLED,
    EXCLUSIVE: DISABLED,
  })
  const cargo = {
    offeringCode: 'PARCEL',
    offeringName: 'Paquetería',
    slot: {
      id: 90,
      date: '2026-12-14',
      departureTime: '09:00:00',
      route: 'Rojas a Junín',
      capacity: null,
      bookedSeats: 0,
      status: 'ACTIVE',
    },
  }

  it('shows its departures of today without seats, linked to the parcels', async () => {
    server.use(
      loggedInAs(admin),
      onlyParcels,
      http.get(`${API}/admin/dashboard`, () =>
        HttpResponse.json({
          ...quietDashboard,
          today: { ...quietDashboard.today, departureCount: 1, departures: [cargo] },
        }),
      ),
    )
    renderApp('/admin')

    const today = await screen.findByRole('region', { name: 'Salidas de hoy' })
    const link = within(today).getByRole('link', { name: /09:00 Rojas a Junín/ })
    expect(link).toHaveAttribute(
      'href',
      '/admin/paquetes?estado=todos&desde=2026-12-14&hasta=2026-12-14',
    )
    expect(within(today).queryByText(/lugares/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Puerta a puerta|pasajeros/i)).not.toBeInTheDocument()
  })

  it('closes one of its departures to new parcels from the parcels section', async () => {
    let parcelsClosed = false
    server.use(
      loggedInAs(admin),
      csrfHandler,
      onlyParcels,
      parcelSearch(() => []),
      http.get(`${API}/admin/agenda`, () =>
        HttpResponse.json({
          date: '2026-12-14',
          slots: [
            { ...cargo, passengers: [], parcelsClosed },
            { ...cargo, offeringCode: 'DOOR_TO_DOOR', slot: { ...cargo.slot, id: 91, route: 'X' } },
          ],
        }),
      ),
      http.put(`${API}/admin/slots/90/parcel-closure`, () => {
        parcelsClosed = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/admin/paquetes')

    await user.click(await screen.findByRole('button', { name: 'Salidas del día' }))
    const dialog = await screen.findByRole('dialog', { name: 'Salidas de paquetes' })
    const departure = await within(dialog).findByRole('region', { name: '09:00 · Rojas a Junín' })
    expect(within(dialog).getAllByRole('region')).toHaveLength(1)
    await user.click(within(departure).getByRole('button', { name: 'No recibir más paquetes' }))

    expect(await within(departure).findByText('Esta salida no recibe más paquetes.')).toBeVisible()
  })
})

describe('panel of a company with some services', () => {
  it('only has the sections, numbers and settings of what it offers', async () => {
    server.use(
      loggedInAs(admin),
      emptyDashboard,
      servicesAre({ PARCEL: DISABLED, DOOR_TO_DOOR: DISABLED }),
      http.get(`${API}/admin/offerings/3/rates`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    renderApp('/admin')

    const metrics = within(await screen.findByRole('list', { name: 'Indicadores' }))
    expect(
      metrics.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      ['Hoy 0 Salidas de hoy', '/admin/exclusivos?estado=todos&desde=2026-12-14&hasta=2026-12-14'],
      [
        'Hoy 0 Pasajeros confirmados',
        '/admin/exclusivos?estado=CONFIRMED&desde=2026-12-14&hasta=2026-12-14',
      ],
      ['Acumulado 0 Pagos pendientes', '/admin/exclusivos?estado=PENDING_PAYMENT'],
    ])
    expect(screen.getByText('Los próximos viajes están en Exclusivos.')).toBeVisible()
    expect(await menuLinks()).toEqual(['Inicio', 'Exclusivos', 'Configuración'])

    await user.click(screen.getByRole('link', { name: 'Configuración' }))
    await user.click(await screen.findByRole('link', { name: 'Tarifas' }))
    const services = within(await screen.findByRole('group', { name: 'Servicio' }))
    expect(services.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Viaje exclusivo',
    ])
  })

  it('does not open the section of a disabled service', async () => {
    server.use(loggedInAs(admin), servicesAre({ PARCEL: DISABLED }))
    renderApp('/admin/paquetes')

    expect(await screen.findByText('Este servicio está deshabilitado')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ver servicios' })).toHaveAttribute(
      'href',
      '/admin/configuracion/servicios',
    )
  })

  it('says that a service is closing, and offers no new bookings', async () => {
    server.use(
      loggedInAs(admin),
      servicesAre({ PARCEL: DISABLED, DOOR_TO_DOOR: { status: 'CLOSING' } }),
      ...emptyDoorToDoor,
    )
    renderApp('/admin/puerta-a-puerta')

    expect(await screen.findByText('Servicio en cierre')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Puerta a puerta', level: 1 })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Nueva reserva' })).not.toBeInTheDocument()
  })

  it('points to the services when every one is disabled', async () => {
    server.use(
      loggedInAs(admin),
      emptyDashboard,
      servicesAre({ PARCEL: DISABLED, DOOR_TO_DOOR: DISABLED, EXCLUSIVE: DISABLED }),
    )
    renderApp('/admin')

    expect(await screen.findByText('No hay servicios habilitados.')).toBeVisible()
    expect(await menuLinks()).toEqual(['Inicio', 'Configuración'])
  })

  it('keeps working if the services cannot be loaded', async () => {
    server.use(
      loggedInAs(admin),
      csrfHandler,
      parcelSearch(() => []),
      http.get(`${API}/admin/offerings`, () => problem(422, 'No disponible.')),
    )
    renderApp('/admin/paquetes')

    expect(await screen.findByText('Todavía no hay paquetes.')).toBeVisible()
    expect(await menuLinks()).toContain('Paquetes')
  })
})
