import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, admin, csrfHandler, loggedInAs, problem } from '../../../test/handlers'
import { PUBLIC } from '../../../test/publicApi'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import type { Offering } from '../../catalog'
import type { BlockedPeriod, Rate, Schedule } from './types'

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

const parcels: Offering = {
  id: 2,
  code: 'PARCEL',
  name: 'Paquetería',
  pricingMode: 'QUOTED',
}

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([doorToDoor, exclusive])),
  http.get(`${API}/admin/blocked-periods/affected-bookings`, () => HttpResponse.json([])),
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
  it('opens on the blocked days tab and blocks one offering', async () => {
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
    const { router } = renderApp('/admin/configuracion')

    expect(await screen.findByText('No hay días bloqueados')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/configuracion/bloqueos')

    await user.type(screen.getByLabelText('Desde'), '05/01/2099')
    await user.type(screen.getByLabelText('Hasta'), '05/01/2099')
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
      { id: 2, variant: 'STANDARD', amount: 35000, currency: 'ARS', validFrom: '2099-03-01' },
      { id: 1, variant: 'STANDARD', amount: 30000, currency: 'ARS', validFrom: '2020-01-01' },
    ]
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings/1/rates`, () => HttpResponse.json(rates)),
      http.post(`${API}/admin/offerings/1/rates`, async ({ request }) => {
        sentBody = await request.json()
        rates = [
          { id: 3, variant: 'STANDARD', amount: 40000.5, currency: 'ARS', validFrom: '2099-06-01' },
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

    await user.type(screen.getByLabelText('Precio por lugar'), '40.000,50')
    await user.clear(screen.getByLabelText('Vale desde'))
    await user.type(screen.getByLabelText('Vale desde'), '01/06/2099')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))

    expect(await screen.findByText('Precio cargado')).toBeInTheDocument()
    expect(sentBody).toEqual({ variant: 'STANDARD', amount: 40000.5, validFrom: '2099-06-01' })
    expect(await within(price).findByText(/40\.000,50/)).toBeInTheDocument()
  })

  it('switches between services: price per trip for the exclusive one', async () => {
    server.use(
      http.get(`${API}/admin/offerings/1/rates`, () => HttpResponse.json([])),
      http.get(`${API}/admin/offerings/3/rates`, () =>
        HttpResponse.json([
          { id: 7, variant: 'STANDARD', amount: 90000, currency: 'ARS', validFrom: '2020-01-01' },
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
    expect(screen.getByLabelText('Precio por viaje')).toBeInTheDocument()
  })

  it('loads the base price of a parcel size', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${PUBLIC}/offerings`, () => HttpResponse.json([parcels])),
      http.get(`${API}/admin/offerings/2/rates`, () =>
        HttpResponse.json([
          { id: 8, variant: 'SMALL', amount: 3000, currency: 'ARS', validFrom: '2020-01-01' },
        ]),
      ),
      http.post(`${API}/admin/offerings/2/rates`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          { id: 9, variant: 'LARGE', amount: 9000, currency: 'ARS', validFrom: '2099-01-01' },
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
      expect(sentBody).toEqual({ variant: 'LARGE', amount: 9000, validFrom: '2099-01-01' }),
    )
  })
})

describe('schedules', () => {
  const monday: Schedule = {
    id: 11,
    dayOfWeek: 1,
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    capacity: 4,
    active: true,
  }

  it('changes the time and lists the customers to tell', async () => {
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings/1/schedules`, () => HttpResponse.json([monday])),
      http.put(`${API}/admin/schedules/11`, async ({ request }) => {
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

    expect(await within(item).findByText(/Avisales a estos clientes/)).toBeInTheDocument()
    expect(sentBody).toEqual({ departureTime: '04:00', route: 'Rojas a Capital', capacity: 4 })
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
          { id: 30, dayOfWeek: 2, departureTime: null, route: null, capacity: 4, active: true },
          { status: 201 },
        )
      }),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/horarios')

    await user.click(await screen.findByRole('button', { name: 'Viaje exclusivo' }))
    expect(await screen.findByText('Este servicio no tiene horarios cargados.')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Día'), 'Martes')
    await user.type(screen.getByLabelText('Cupo'), '4')
    await user.click(screen.getByRole('button', { name: 'Agregar horario' }))

    expect(await screen.findByText(/Horario agregado/)).toBeInTheDocument()
    expect(sentBody).toEqual({ dayOfWeek: 2, capacity: 4 })
  })

  it('deactivates a schedule after confirming', async () => {
    let active = true
    server.use(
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

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese horario ya existe')
  })
})
