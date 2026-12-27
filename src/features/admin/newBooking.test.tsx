import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { API, admin, csrfHandler, emptyDoorToDoor, loggedInAs, problem } from '../../test/handlers'
import {
  calendarDays,
  created,
  fillCustomer,
  freezeToday,
  PUBLIC,
  SENT_CUSTOMER,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

const slot = {
  id: 10,
  date: '2026-12-14',
  departureTime: '03:00:00',
  route: 'Rojas a Capital',
  freeSeats: 4,
}
const rate = {
  variant: 'STANDARD',
  routeId: null,
  amount: 15000,
  currency: 'ARS',
  validFrom: '2026-12-01',
}
const BOOKINGS = `${API}/admin/door-to-door-bookings`

/** Put the overrides of a test before these: the first match wins. */
function panel(rates: unknown[] = [rate]) {
  return [
    http.get(`${PUBLIC}/offerings/1/calendar`, () =>
      HttpResponse.json(calendarDays(['2026-12-14'], ['2026-12-16'])),
    ),
    http.get(`${PUBLIC}/offerings/1/slots`, ({ request }) =>
      HttpResponse.json(new URL(request.url).searchParams.get('from') === slot.date ? [slot] : []),
    ),
    http.get(`${PUBLIC}/offerings/1/rates`, () => HttpResponse.json(rates)),
    ...emptyDoorToDoor,
    loggedInAs(admin),
    csrfHandler,
  ]
}

async function openDialog(day: string) {
  const user = userEvent.setup()
  const app = renderApp(`/admin/puerta-a-puerta?fecha=${day}`)
  await user.click(await screen.findByRole('button', { name: 'Nueva reserva' }))
  return { user, ...app, dialog: await screen.findByRole('dialog', { name: 'Nueva reserva' }) }
}

async function fillTrip(user: ReturnType<typeof userEvent.setup>, dialog: HTMLElement) {
  await user.type(await within(dialog).findByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(within(dialog).getByLabelText('Dirección de destino'), 'Aeroparque')
  await fillCustomer(user)
}

describe('new booking from the panel', () => {
  beforeEach(freezeToday)

  it('books on the day of the page, shows what to tell the customer and goes to the list', async () => {
    let sentBody: unknown
    server.use(
      http.post(BOOKINGS, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(
          {
            bookingId: 100,
            ...created('DOOR_TO_DOOR', {
              status: 'PENDING_PAYMENT',
              paymentDueAt: new Date(2026, 11, 11, 12).toISOString(),
            }),
          },
          { status: 201 },
        )
      }),
      http.post(`${API}/admin/bookings/100/access-codes`, () =>
        HttpResponse.json(
          { accessCode: 'K7MQ3XPA', expiresAt: new Date(2026, 11, 10, 12, 30).toISOString() },
          { status: 201 },
        ),
      ),
      ...panel(),
    )
    const { user, router, dialog } = await openDialog('2026-12-14')

    // Free seats and price are in sight before confirming.
    expect(await within(dialog).findByText(/4 lugares libres/)).toHaveTextContent(
      /15\.000 por persona/,
    )
    const seats = within(dialog).getByLabelText('Lugares')
    await user.clear(seats)
    await user.type(seats, '2')
    expect(within(dialog).getByText(/^Total:/)).toHaveTextContent(/30\.000/)
    expect(within(dialog).getByRole('group', { name: 'Datos del cliente' })).toBeInTheDocument()
    // The browser must not fill in the data of whoever is typing.
    expect(within(dialog).getByLabelText('Teléfono')).toHaveAttribute('autocomplete', 'off')
    await fillTrip(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Crear reserva' }))

    expect(await within(dialog).findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(within(dialog).getByText('Reserva creada, falta el pago')).toHaveFocus()
    expect(within(dialog).getByText(/hasta las 12:00 del 11\/12\/2026/)).toBeInTheDocument()
    expect(sentBody).toEqual({
      slotId: 10,
      seats: 2,
      originAddress: 'San Martín 123',
      destinationAddress: 'Aeroparque',
      customer: SENT_CUSTOMER,
    })

    // The customer pays on the web: they get in with a code, without leaving the new booking.
    await user.click(within(dialog).getByRole('button', { name: 'Dar acceso' }))
    const access = await screen.findByRole('dialog', { name: 'Dar acceso a la reserva' })
    await user.click(within(access).getByRole('button', { name: 'Generar código de acceso' }))
    expect(await within(access).findByLabelText('Código de acceso')).toHaveTextContent('K7MQ 3XPA')
    await user.click(within(access).getByRole('button', { name: 'Cerrar' }))

    await user.click(within(dialog).getByRole('button', { name: 'Ver en la lista' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(router.state.location.search).toBe('?fecha=2026-12-14&estado=PENDING_PAYMENT')
  })

  it('starts with the calendar when the page shows a past day, and lets change the day', async () => {
    server.use(...panel())
    const { user, dialog } = await openDialog('2026-12-07')

    await user.click(
      await within(dialog).findByRole('button', { name: 'lunes 14 de diciembre, disponible' }),
    )
    expect(await within(dialog).findByText(/03:00 · Rojas a Capital/)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Cambiar día' }))
    expect(
      await within(dialog).findByRole('button', { name: 'miércoles 16 de diciembre, completo' }),
    ).toBeInTheDocument()
  })

  it('shows the error of the backend and keeps what was typed', async () => {
    let requests = 0
    server.use(
      http.post(BOOKINGS, () => {
        requests += 1
        return problem(422, 'No hay lugares suficientes en esta salida.')
      }),
      ...panel(),
    )
    const { user, dialog } = await openDialog('2026-12-14')
    await fillTrip(user, dialog)
    await user.click(within(dialog).getByRole('button', { name: 'Crear reserva' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No hay lugares suficientes')
    expect(within(dialog).getByLabelText('Nombre y apellido')).toHaveValue('Ana Pérez')
    expect(requests).toBe(1)
  })

  it('explains why a day cannot be booked', async () => {
    server.use(...panel([]))
    const { user, dialog } = await openDialog('2026-12-14')
    expect(await within(dialog).findByText(/Cargalo en Configuración, Tarifas/)).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Crear reserva' })).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: 'martes 15 de diciembre' }))
    await user.click(screen.getByRole('button', { name: 'Nueva reserva' }))
    await waitFor(() =>
      expect(screen.getByText(/ya no tiene salidas con lugar/)).toBeInTheDocument(),
    )
  })
})
