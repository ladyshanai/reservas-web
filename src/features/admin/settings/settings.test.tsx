import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  adminOfferings,
  company,
  csrfHandler,
  loggedInAs,
  problem,
} from '../../../test/handlers'
import { PUBLIC } from '../../../test/publicApi'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import type { BlockedPeriod, Rate, Route, Schedule } from './types'

const [parcels, doorToDoor, exclusive] = adminOfferings()

const profile = {
  name: company.name,
  primaryColor: company.primaryColor,
  secondaryColor: company.secondaryColor,
  logoUrl: null,
}

const toCapital: Route = {
  id: 1,
  name: 'Rojas a Capital',
  origin: 'Rojas',
  destination: 'Capital',
  onRequest: false,
  active: true,
}
const onRequestRoute: Route = { ...toCapital, id: 2, name: 'Ida a Ezeiza', onRequest: true }
const routes = [onRequestRoute, toCapital]

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${API}/admin/routes`, () => HttpResponse.json(routes)),
  http.get(`${API}/admin/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
  http.get(`${API}/admin/company/profile`, () => HttpResponse.json(profile)),
  http.get(`${API}/admin/blocked-periods/affected-bookings`, () => HttpResponse.json([])),
  http.get(`${API}/admin/offerings/:id/schedules`, () => HttpResponse.json([])),
]

const affectedAna = {
  bookingId: 9,
  bookingCode: '66VWXYZ2',
  offeringName: 'Puerta a puerta',
  date: '2099-01-05',
  departureTime: '03:00:00',
  seats: 1,
  status: 'CONFIRMED',
  customerName: 'Ana Pérez',
  customerPhone: '2474 111222',
}

describe('blocked days', () => {
  it('blocks one offering', async () => {
    let periods: BlockedPeriod[] = []
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json(periods)),
      http.post(`${API}/admin/blocked-periods`, async ({ request }) => {
        sentBody = await request.json()
        periods = [
          {
            id: 1,
            startDate: '2099-01-05',
            endDate: '2099-01-05',
            reason: 'Feriado',
            offeringId: 1,
            offeringName: 'Puerta a puerta',
          },
        ]
        return HttpResponse.json(periods[0], { status: 201 })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    expect(await screen.findByText('No hay días bloqueados')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Desde'), '05/01/2099')
    // One single day needs nothing else: the end follows the start.
    expect(screen.getByLabelText('Hasta')).toHaveValue('05/01/2099')
    await user.type(screen.getByLabelText('Motivo'), 'Feriado')
    await user.selectOptions(screen.getByLabelText('¿Qué se bloquea?'), 'Solo Puerta a puerta')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))

    // Nothing is sent until the summary is confirmed.
    const dialog = await screen.findByRole('dialog', { name: '¿Bloquear estos días?' })
    expect(within(dialog).getByText('Solo Puerta a puerta · Feriado')).toBeInTheDocument()
    expect(within(dialog).getByText(/Los demás servicios siguen igual/)).toBeInTheDocument()
    expect(sentBody).toBeUndefined()
    expect(await within(dialog).findByText('No hay reservas activas en esas fechas.')).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: 'Sí, bloquear' }))

    const blocked = (await screen.findByText('Feriado')).closest('li')!
    expect(within(blocked).getByText('Solo Puerta a puerta')).toBeInTheDocument()
    // Dates are shown as DD/MM/YYYY (the API keeps YYYY-MM-DD), in the list and in the toast.
    const toasts = screen.getByRole('region', { name: 'Notificaciones' })
    expect(within(toasts).getByText('Días bloqueados')).toBeInTheDocument()
    expect(within(toasts).getByText('lunes 05/01/2099')).toBeInTheDocument()
    expect(screen.getAllByText('lunes 05/01/2099')).toHaveLength(2)
    expect(sentBody).toEqual({
      startDate: '2099-01-05',
      endDate: '2099-01-05',
      reason: 'Feriado',
      offeringId: 1,
    })
  })

  it('rejects past dates and an end before the start before calling the backend', async () => {
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json([])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    await user.type(await screen.findByLabelText('Desde'), '01/01/2000')
    await user.type(screen.getByLabelText('Hasta'), '01/01/1999')
    await user.type(screen.getByLabelText('Motivo'), 'x')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))

    expect(await screen.findAllByText('No se pueden usar fechas pasadas')).toHaveLength(2)
  })

  it('rejects a day that does not exist', async () => {
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json([])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    await user.type(await screen.findByLabelText('Desde'), '31/02/2099')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))

    expect(await screen.findByText(/^Escribí una fecha válida/)).toBeInTheDocument()
    expect(screen.getByText('Indicá la fecha de fin')).toBeInTheDocument()
  })

  it('shows the bookings in the way before blocking, and does not offer to go on', async () => {
    let asked = ''
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json([])),
      http.get(`${API}/admin/blocked-periods/affected-bookings`, ({ request }) => {
        asked = new URL(request.url).search
        return HttpResponse.json([affectedAna])
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    await user.type(await screen.findByLabelText('Desde'), '05/01/2099')
    await user.type(screen.getByLabelText('Hasta'), '05/01/2099')
    await user.type(screen.getByLabelText('Motivo'), 'Feriado')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Hay 1 reserva activa en esas fechas')).toBeVisible()
    expect(within(dialog).getByRole('link', { name: '2474 111222' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Sí, bloquear' })).not.toBeInTheDocument()
    expect(asked).toBe('?startDate=2099-01-05&endDate=2099-01-05')
  })

  it('still lets the backend decide when the bookings cannot be checked', async () => {
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json([])),
      http.get(`${API}/admin/blocked-periods/affected-bookings`, () => problem(500, 'Error')),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    await user.type(await screen.findByLabelText('Desde'), '05/01/2099')
    await user.type(screen.getByLabelText('Hasta'), '05/01/2099')
    await user.type(screen.getByLabelText('Motivo'), 'Feriado')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))

    expect(await screen.findByText(/No pudimos revisar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sí, bloquear' })).toBeEnabled()
  })

  it('lists the bookings that arrive while the block is being confirmed', async () => {
    server.use(
      http.get(`${API}/admin/blocked-periods`, () => HttpResponse.json([])),
      http.post(`${API}/admin/blocked-periods`, () =>
        HttpResponse.json(
          {
            status: 409,
            title: 'Conflicto',
            detail: 'Hay reservas activas en esas fechas. Cancelá primero las salidas o viajes.',
            bookings: [affectedAna],
          },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/bloqueos')

    await user.type(await screen.findByLabelText('Desde'), '05/01/2099')
    await user.type(screen.getByLabelText('Hasta'), '05/01/2099')
    await user.type(screen.getByLabelText('Motivo'), 'Feriado')
    await user.click(screen.getByRole('button', { name: 'Bloquear días' }))
    expect(
      await screen.findByText('No se va a poder reservar ningún servicio en esas fechas.'),
    ).toBeInTheDocument()
    await screen.findByText('No hay reservas activas en esas fechas.')
    await user.click(screen.getByRole('button', { name: 'Sí, bloquear' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Hay reservas activas')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Motivo')).toHaveValue('Feriado')
    expect(screen.getByRole('link', { name: '2474 111222' })).toBeInTheDocument()
    expect(screen.getByText('66VW XYZ2')).toBeInTheDocument()
  })
})

describe('rates', () => {
  it('marks the current and upcoming rates and adds a new one', async () => {
    let rates: Rate[] = [
      {
        id: 2,
        variant: 'STANDARD',
        routeId: null,
        amount: 35000,
        currency: 'ARS',
        validFrom: '2099-03-01',
      },
      {
        id: 1,
        variant: 'STANDARD',
        routeId: null,
        amount: 30000,
        currency: 'ARS',
        validFrom: '2020-01-01',
      },
    ]
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings/1/rates`, () => HttpResponse.json(rates)),
      http.post(`${API}/admin/offerings/1/rates`, async ({ request }) => {
        sentBody = await request.json()
        rates = [
          {
            id: 3,
            variant: 'STANDARD',
            routeId: null,
            amount: 40000.5,
            currency: 'ARS',
            validFrom: '2099-06-01',
          },
          ...rates,
        ]
        return HttpResponse.json(rates[0], { status: 201 })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/tarifas')

    const price = await screen.findByRole('region', { name: 'Precio' })
    expect(within(price).getByText(/30\.000/)).toBeInTheDocument()
    expect(within(price).getByText('Vigente').nextSibling).toHaveTextContent('Desde el 01/01/2020')
    expect(within(price).getByText('Próximos precios').nextSibling).toHaveTextContent(
      /^Desde el 01\/03\/2099\$\s35\.000$/,
    )

    await user.click(screen.getByRole('button', { name: 'Ver historial' }))
    const history = await screen.findByRole('dialog', { name: 'Historial de precios' })
    expect(
      within(history)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell').at(-1)?.textContent),
    ).toEqual(['Programado', 'Vigente'])
    await user.click(within(history).getByRole('button', { name: 'Cerrar' }))

    await user.type(screen.getByLabelText('Precio por persona'), '40.000,50')
    await user.clear(screen.getByLabelText('Vale desde'))
    await user.type(screen.getByLabelText('Vale desde'), '01/06/2099')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))

    expect(await screen.findByText('Precio cargado')).toBeInTheDocument()
    expect(sentBody).toEqual({
      variant: 'STANDARD',
      amount: 40000.5,
      validFrom: '2099-06-01',
    })
    expect(await within(price).findByText(/40\.000,50/)).toBeInTheDocument()
  })

  it('gives a route its own price, and says it uses the one of every route until then', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings/1/rates`, () =>
        HttpResponse.json([
          {
            id: 1,
            variant: 'STANDARD',
            routeId: null,
            amount: 30000,
            currency: 'ARS',
            validFrom: '2020-01-01',
          },
        ]),
      ),
      http.post(`${API}/admin/offerings/1/rates`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          { id: 2, variant: 'STANDARD', routeId: 1, amount: 20000, currency: 'ARS' },
          { status: 201 },
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/tarifas')

    const route = await screen.findByLabelText('Recorrido')
    // The route offered only on request belongs to the exclusive trips.
    expect(
      within(route)
        .getAllByRole('option')
        .map(({ textContent }) => textContent),
    ).toEqual(['Todos los recorridos', 'Rojas a Capital'])
    await user.selectOptions(route, 'Rojas a Capital')

    const price = screen.getByRole('region', { name: 'Precio' })
    expect(within(price).getByText(/30\.000/)).toBeInTheDocument()
    expect(within(price).getByText('Usa el precio de todos los recorridos')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Precio por persona'), '20000')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))
    await waitFor(() => expect(sentBody).toMatchObject({ routeId: 1, amount: 20000 }))
  })

  it('switches between services: price per trip for the exclusive one', async () => {
    server.use(
      http.get(`${API}/admin/offerings/1/rates`, () => HttpResponse.json([])),
      http.get(`${API}/admin/offerings/3/rates`, () =>
        HttpResponse.json([
          {
            id: 7,
            variant: 'STANDARD',
            routeId: null,
            amount: 90000,
            currency: 'ARS',
            validFrom: '2020-01-01',
          },
        ]),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/tarifas')

    const services = await screen.findByRole('group', { name: 'Servicio' })
    expect(within(services).getByRole('button', { name: 'Puerta a puerta' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(services).getByRole('button', { name: 'Viaje exclusivo' }))

    expect(await screen.findByText(/90\.000/)).toBeInTheDocument()
    expect(screen.getByLabelText('Precio por vehículo')).toBeInTheDocument()
  })

  it('loads the base price of a parcel size', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings`, () => HttpResponse.json([parcels])),
      http.get(`${API}/admin/offerings/2/rates`, () =>
        HttpResponse.json([
          {
            id: 8,
            variant: 'SMALL',
            routeId: null,
            amount: 3000,
            currency: 'ARS',
            validFrom: '2020-01-01',
          },
        ]),
      ),
      http.post(`${API}/admin/offerings/2/rates`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          {
            id: 9,
            variant: 'LARGE',
            routeId: null,
            amount: 9000,
            currency: 'ARS',
            validFrom: '2099-01-01',
          },
          { status: 201 },
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/tarifas')

    const small = await screen.findByRole('region', { name: 'Chico' })
    expect(within(small).getByText(/3\.000/)).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Grande' })).getByText('Sin precio vigente'),
    ).toBeInTheDocument()
    expect(screen.getByText(/cada pedido lo seguís cotizando vos/)).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Tamaño'), 'LARGE')
    await user.type(screen.getByLabelText('Precio base'), '9000')
    await user.clear(screen.getByLabelText('Vale desde'))
    await user.type(screen.getByLabelText('Vale desde'), '01/01/2099')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))

    await waitFor(() =>
      expect(sentBody).toEqual({
        variant: 'LARGE',
        amount: 9000,
        validFrom: '2099-01-01',
      }),
    )
  })
})

describe('schedules', () => {
  const monday: Schedule = {
    id: 11,
    dayOfWeek: 1,
    departureTime: '03:00:00',
    routeId: 1,
    route: 'Rojas a Capital',
    capacity: 4,
    active: true,
  }

  const bookings = (...found: (typeof affectedAna)[]) =>
    http.get(`${API}/admin/schedules/11/affected-bookings`, () => HttpResponse.json(found))

  it('changes the time after showing who it touches, and lists the customers to tell', async () => {
    let sentBody: unknown
    let puts = 0
    server.use(
      bookings(affectedAna),
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.put(`${API}/admin/schedules/11`, async ({ request }) => {
        puts += 1
        sentBody = await request.json()
        return HttpResponse.json({
          schedule: { ...monday, departureTime: '04:00:00' },
          affectedBookings: [affectedAna],
        })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    const item = await screen.findByRole('listitem', {
      name: 'Lunes: 03:00 · Rojas a Capital · Cupo 4',
    })
    await user.click(within(item).getByRole('button', { name: 'Editar' }))
    const time = within(item).getByLabelText('Hora de salida')
    await user.clear(time)
    await user.type(time, '04:00')
    await user.click(within(item).getByRole('button', { name: 'Guardar cambios' }))

    let dialog = await screen.findByRole('dialog', { name: '¿Cambiar este horario?' })
    expect(await within(dialog).findByText('Hay 1 reserva en sus próximas salidas')).toBeVisible()
    expect(within(dialog).getByText(/Ana Pérez/)).toBeInTheDocument()
    expect(within(dialog).getByText('03:00 · Rojas a Capital')).toBeInTheDocument()
    expect(within(dialog).getByText('04:00 · Rojas a Capital')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }))
    expect(puts).toBe(0)
    expect(time).toHaveValue('04:00')

    await user.click(within(item).getByRole('button', { name: 'Guardar cambios' }))
    dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Sí, cambiar' })
    await waitFor(() => expect(confirm).toBeEnabled())
    await user.dblClick(confirm)

    expect(await within(item).findByText(/Horario guardado. Avisales/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(puts).toBe(1)
    expect(sentBody).toEqual({ departureTime: '04:00', routeId: 1, capacity: 4 })
  })

  it('shows the departures that stop a smaller capacity', async () => {
    server.use(
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.put(`${API}/admin/schedules/11`, () =>
        HttpResponse.json(
          {
            status: 409,
            detail: 'Hay salidas con más lugares vendidos que el cupo nuevo.',
            slots: [
              {
                id: 50,
                date: '2099-01-05',
                departureTime: '03:00:00',
                routeId: 1,
                route: 'Rojas a Capital',
                capacity: 4,
                bookedSeats: 3,
                status: 'ACTIVE',
              },
            ],
          },
          { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    const item = await screen.findByRole('listitem', { name: /Lunes/ })
    await user.click(within(item).getByRole('button', { name: 'Editar' }))
    const capacity = within(item).getByLabelText('Cupo')
    await user.clear(capacity)
    await user.type(capacity, '2')
    await user.click(within(item).getByRole('button', { name: 'Guardar cambios' }))

    expect(await within(item).findByText(/3 vendidos/)).toBeInTheDocument()
  })

  it('adds a day to the exclusive trip without a time', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings/3/schedules`, () => HttpResponse.json([])),
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.post(`${API}/admin/offerings/3/schedules`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          {
            id: 30,
            dayOfWeek: 2,
            departureTime: null,
            routeId: null,
            route: null,
            capacity: 4,
            active: true,
          },
          { status: 201 },
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.click(await screen.findByRole('button', { name: 'Viaje exclusivo' }))
    expect(
      await screen.findByText('No hay días habilitados: no se puede reservar.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Hora de salida')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Recorrido')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Día'), 'Martes')
    await user.type(screen.getByLabelText('Máximo de pasajeros'), '4')
    await user.click(screen.getByRole('button', { name: 'Habilitar día' }))

    expect(await screen.findByText(/Día habilitado/)).toBeInTheDocument()
    expect(sentBody).toEqual({ dayOfWeek: 2, capacity: 4 })
  })

  it('sends parcels to the schedules of the departures they travel on', async () => {
    server.use(
      http.get(`${API}/admin/offerings`, () => HttpResponse.json([doorToDoor, parcels])),
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.get(`${API}/admin/offerings/2/schedules`, () => HttpResponse.json([])),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.click(await screen.findByRole('button', { name: 'Paquetería' }))

    expect(screen.getByText(/viajan en las salidas de Puerta a puerta/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar horario' })).not.toBeInTheDocument()
  })

  it('loads the own departures of the parcels, without capacity', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings`, () =>
        HttpResponse.json([{ ...parcels, baseOfferingId: null }]),
      ),
      http.post(`${API}/admin/offerings/2/schedules`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json({ ...monday, id: 40, capacity: null }, { status: 201 })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.selectOptions(await screen.findByLabelText('Día'), 'Lunes')
    await user.type(screen.getByLabelText('Hora de salida'), '09:00')
    await user.selectOptions(screen.getByLabelText('Recorrido'), 'Rojas a Capital')
    expect(screen.queryByLabelText('Cupo')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Agregar horario' }))

    expect(await screen.findByText('Horario agregado')).toBeInTheDocument()
    expect(sentBody).toEqual({ dayOfWeek: 1, departureTime: '09:00', routeId: 1 })
  })

  it('still lets the change be made when the bookings cannot be checked, and shows its error', async () => {
    server.use(
      http.get(`${API}/admin/schedules/11/affected-bookings`, () => problem(500, 'Falló')),
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.put(`${API}/admin/schedules/11`, () => problem(409, 'Ya existe ese horario.')),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    const item = await screen.findByRole('listitem', { name: /Lunes/ })
    await user.click(within(item).getByRole('button', { name: 'Editar' }))
    await user.selectOptions(within(item).getByLabelText('Recorrido'), 'Ida a Ezeiza')
    await user.click(within(item).getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText(/No pudimos revisar si hay reservas/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sí, cambiar' }))

    expect(await within(item).findByText('Ya existe ese horario.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('deactivates a schedule after confirming', async () => {
    let active = true
    server.use(
      bookings(),
      http.get(`${API}/admin/offerings/1/schedules`, () =>
        HttpResponse.json([{ ...monday, active }]),
      ),
      http.patch(`${API}/admin/schedules/11`, () => {
        active = false
        return HttpResponse.json({ schedule: { ...monday, active }, affectedBookings: [] })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.click(await screen.findByRole('button', { name: 'Desactivar' }))
    expect(await screen.findByText('No hay reservas en sus próximas salidas.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Sí, desactivar' }))

    expect(await screen.findByText('Inactivo')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Activar' })).toBeInTheDocument())
  })

  it('shows backend errors', async () => {
    server.use(
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([])),
      http.post(`${API}/admin/offerings/1/schedules`, () =>
        problem(409, 'Ese horario ya existe para el servicio.'),
      ),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.selectOptions(await screen.findByLabelText('Día'), 'Lunes')
    await user.click(screen.getByRole('button', { name: 'Agregar horario' }))
    expect(await screen.findByText('Indicá una hora válida')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Hora de salida'), '03:00')
    await user.type(screen.getByLabelText('Cupo'), '4')
    await user.click(screen.getByRole('button', { name: 'Agregar horario' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese horario ya existe')
  })
})

describe('contact', () => {
  const openContact = async (saved: { whatsapp: string | null; email: string | null }) => {
    const sent: unknown[] = []
    server.use(
      http.get(`${API}/admin/company/contact`, () => HttpResponse.json(saved)),
      http.put(`${API}/admin/company/contact`, async ({ request }) => {
        sent.push(await request.json())
        return HttpResponse.json({ whatsapp: '2475408616', email: null })
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/empresa')
    return { user, sent, whatsapp: await screen.findByLabelText('WhatsApp') }
  }

  it('saves the contact and shows it as it was stored', async () => {
    const { user, sent, whatsapp } = await openContact({ whatsapp: null, email: 'viejo@cs.com' })
    expect(screen.getByLabelText('Email')).toHaveValue('viejo@cs.com')

    await user.type(whatsapp, '02475 15 408616')
    await user.clear(screen.getByLabelText('Email'))
    await user.dblClick(screen.getByRole('button', { name: 'Guardar contacto' }))

    expect(await screen.findByText('Contacto guardado')).toBeInTheDocument()
    expect(sent).toEqual([{ whatsapp: '02475 15 408616', email: '' }])
    expect(whatsapp).toHaveValue('2475408616')
  })

  it('does not send a phone or an email nobody could use', async () => {
    const { user, sent, whatsapp } = await openContact({ whatsapp: null, email: null })

    await user.type(whatsapp, '408616')
    await user.type(screen.getByLabelText('Email'), 'hola')
    await user.click(screen.getByRole('button', { name: 'Guardar contacto' }))

    expect(await screen.findByText(/Ingresá un celular de Argentina/)).toBeInTheDocument()
    expect(screen.getByText('El email no es válido')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('is shown to visitors at the bottom of the website, only when published', async () => {
    server.use(
      http.get(PUBLIC, () =>
        HttpResponse.json({ ...company, whatsapp: '2475408616', email: 'hola@cs.com' }),
      ),
      ...asAdmin,
    )
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'WhatsApp 2475408616' })).toHaveAttribute(
      'href',
      'https://wa.me/5492475408616',
    )
    expect(screen.getByRole('link', { name: 'hola@cs.com' })).toBeInTheDocument()
  })

  it('shows nothing to visitors when there is no contact', async () => {
    renderApp('/')

    expect(await screen.findByRole('region', { name: company.name })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
  })
})
