import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { anonymous, company, csrfHandler, problem } from '../../test/handlers'
import {
  bookingSummary,
  calendarDays,
  chooseDay,
  CODE,
  created,
  customerParcel,
  customerTrip,
  freezeToday,
  nextStep,
  optionsOf,
  PUBLIC,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { CustomerBooking, MyBooking } from './types'

const NOT_FOUND = 'No encontramos una reserva con ese código.'

function doorToDoor(overrides: Partial<CustomerBooking['booking']> = {}): CustomerBooking {
  return {
    kind: 'DOOR_TO_DOOR',
    booking: bookingSummary(overrides),
    paymentOptions: optionsOf(bookingSummary(overrides)),
    transfer: {
      originAddress: 'San Martín 123',
      destinationAddress: 'Aeroparque',
      flightCode: null,
    },
    parcel: null,
    exclusiveTrip: null,
    paymentStatus: 'APPROVED',
    cancellation: null,
  }
}

function withParcel(parcel = customerParcel()): CustomerBooking {
  return {
    kind: 'PARCEL',
    booking: bookingSummary({ offeringName: 'Paquetería', status: parcel.status, seats: 0 }),
    paymentOptions: null,
    transfer: null,
    parcel,
    exclusiveTrip: null,
    paymentStatus: null,
    cancellation: null,
  }
}

function withTrip(trip = customerTrip()): CustomerBooking {
  return {
    kind: 'EXCLUSIVE_TRIP',
    booking: bookingSummary({ offeringName: 'Viaje exclusivo', status: trip.status }),
    paymentOptions: optionsOf(bookingSummary({ status: trip.status })),
    transfer: null,
    parcel: null,
    exclusiveTrip: trip,
    paymentStatus: null,
    cancellation: null,
  }
}

const PUBLIC_VIEW = {
  code: CODE,
  offeringName: 'Puerta a puerta',
  date: '2026-12-14',
  status: 'PENDING_PAYMENT',
}

function listed(changes: Partial<MyBooking> = {}): MyBooking {
  return {
    code: CODE,
    offeringName: 'Puerta a puerta',
    date: '2026-12-14',
    status: 'CONFIRMED',
    time: '03:00:00',
    route: 'Rojas a Capital',
    price: 30000,
    paymentDueAt: null,
    paymentStatus: 'APPROVED',
    upcoming: true,
    ...changes,
  }
}

function lists(...bookings: MyBooking[]) {
  return http.get(`${PUBLIC}/bookings`, () => HttpResponse.json(bookings))
}

const noBookings = http.get(`${PUBLIC}/bookings`, () => HttpResponse.json([]))

/** This browser may manage the booking: it gets whatever `current` returns at that moment. */
function opensHere(current: () => CustomerBooking) {
  return http.get(`${PUBLIC}/bookings/${CODE}`, () => HttpResponse.json(current()))
}

const notHere = http.get(`${PUBLIC}/bookings/:code`, () =>
  problem(404, 'No encontramos esa reserva en este dispositivo.'),
)

async function lookUp(user: UserEvent, code = CODE) {
  await user.type(await screen.findByLabelText('Código de reserva'), code)
  await user.click(screen.getByRole('button', { name: 'Buscar reserva' }))
}

function jpeg(name: string): File {
  return new File(['fake-jpeg'], name, { type: 'image/jpeg' })
}

describe('looking up a booking', () => {
  it('opens it with only the code, in any format, where it was booked', async () => {
    server.use(
      noBookings,
      opensHere(() => doorToDoor()),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/mi-reserva')

    expect(screen.queryByLabelText('Teléfono')).not.toBeInTheDocument()
    await lookUp(user, '33ym-zcex')

    const card = await screen.findByRole('article', { name: 'Puerta a puerta' })
    expect(within(card).getByText('33YM ZCEX')).toBeInTheDocument()
    expect(within(card).getByText(/San Martín 123 → Aeroparque/)).toBeInTheDocument()
    expect(within(card).getByText('Confirmada')).toBeInTheDocument()
    // After "#": browsers never send it to the server.
    expect(router.state.location).toMatchObject({ hash: `#codigo=${CODE}`, search: '' })
  })

  it('lists the bookings of this device, which open without typing the code', async () => {
    server.use(
      lists(listed()),
      opensHere(() => doorToDoor()),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await user.click(await screen.findByRole('link', { name: /Ver detalle.*Puerta a puerta/ }))

    expect(await screen.findByText(/San Martín 123 → Aeroparque/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tu reserva' })).toHaveFocus()
  })

  it('shows why a code was not found, and asks again on retry', async () => {
    let attempts = 0
    server.use(
      csrfHandler,
      noBookings,
      notHere,
      http.post(`${PUBLIC}/booking-lookups`, () => {
        attempts += 1
        return problem(404, NOT_FOUND)
      }),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(NOT_FOUND)

    await user.click(screen.getByRole('button', { name: 'Buscar reserva' }))
    await waitFor(() => expect(attempts).toBe(2))
  })

  it('checks the code format before asking the backend', async () => {
    server.use(noBookings)
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user, 'ABC')

    expect(await screen.findByText('El código tiene 8 letras y números')).toBeInTheDocument()
  })

  it('shows the block after too many failed attempts', async () => {
    server.use(
      csrfHandler,
      noBookings,
      notHere,
      http.post(`${PUBLIC}/booking-lookups`, () =>
        problem(429, 'Demasiados intentos. Esperá unos minutos y volvé a probar.'),
      ),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos')
  })

  it('opens the booking right away coming from the confirmation screen', async () => {
    server.use(
      csrfHandler,
      http.get(`${PUBLIC}/exclusive-trips/routes`, () => HttpResponse.json([])),
      http.get(`${PUBLIC}/exclusive-trips/available-days`, () =>
        HttpResponse.json([{ date: '2026-12-15', maxPassengers: 4 }]),
      ),
      http.get(`${PUBLIC}/exclusive-trips/calendar`, () =>
        HttpResponse.json(calendarDays(['2026-12-15'])),
      ),
      http.get(`${PUBLIC}/offerings`, () =>
        HttpResponse.json([
          { id: 3, code: 'EXCLUSIVE', name: 'Viaje exclusivo', pricingMode: 'FIXED' },
        ]),
      ),
      http.get(`${PUBLIC}/offerings/3/rates`, () =>
        HttpResponse.json([
          {
            variant: 'STANDARD',
            routeId: null,
            amount: 90000,
            currency: 'ARS',
            validFrom: '2026-12-01',
          },
        ]),
      ),
      http.post(`${PUBLIC}/exclusive-trips`, () =>
        HttpResponse.json(created('EXCLUSIVE_TRIP', { offeringName: 'Viaje exclusivo' }), {
          status: 201,
        }),
      ),
      noBookings,
      opensHere(() => withTrip()),
    )
    const user = userEvent.setup()
    freezeToday()
    const { router } = renderApp('/viaje-exclusivo')

    await chooseDay(user, 'martes 15 de diciembre')
    await user.type(await screen.findByLabelText('Horario deseado'), '08:30')
    await nextStep(user, 'Origen, destino y pasajeros')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Ezeiza')
    await nextStep(user, 'Tus datos')
    await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
    await user.type(screen.getByLabelText('Teléfono'), '2474 55-1234')
    await nextStep(user, 'Revisá tu viaje')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))
    await user.click(await screen.findByRole('link', { name: 'Ver mi reserva' }))

    expect(await screen.findByRole('article', { name: /Viaje exclusivo/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
  })

  it('sends to the lookup page when the confirmation is opened directly', async () => {
    server.use(noBookings)
    const { router } = renderApp('/reserva-confirmada')

    expect(await screen.findByLabelText('Código de reserva')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
  })

  it('offers "Mis reservas" in the header of the public pages', async () => {
    server.use(anonymous)
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'Mis reservas' })).toHaveAttribute(
      'href',
      '/mi-reserva',
    )
  })
})

describe('the bookings of this device', () => {
  const soon = () => new Date(Date.now() + 30 * 60_000).toISOString()
  const card = (name: string) => within(screen.getByRole('article', { name }))

  it('puts first what comes next, with the action each one waits for', async () => {
    server.use(
      lists(
        listed({ code: 'AAAAAAA2', offeringName: 'Viaje exclusivo', date: '2026-12-20' }),
        listed({
          code: 'AAAAAAA3',
          offeringName: 'Paquetería',
          date: '2026-12-16',
          status: 'QUOTED',
          price: 7500,
          paymentStatus: null,
        }),
        listed({ status: 'PENDING_PAYMENT', paymentDueAt: soon(), paymentStatus: 'PENDING' }),
      ),
    )
    renderApp('/mi-reserva')

    expect(await screen.findByRole('button', { name: 'Próximas 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual([
      'Puerta a puerta',
      'Paquetería',
      'Viaje exclusivo',
    ])

    const trip = card('Puerta a puerta')
    expect(trip.getByText('Falta pagar')).toBeInTheDocument()
    expect(trip.getByText('Lunes 14 de diciembre, 03:00 h')).toBeInTheDocument()
    expect(trip.getByText('Rojas a Capital')).toBeInTheDocument()
    expect(trip.getByText(/30\.000 · pagá antes de las \d\d:\d\d/)).toBeInTheDocument()
    expect(trip.getByRole('link', { name: /^Pagar/ })).toHaveAttribute(
      'href',
      `/mi-reserva#codigo=${CODE}`,
    )
    expect(trip.queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument()

    const parcel = card('Paquetería')
    expect(parcel.getByText('Tenés un precio')).toBeInTheDocument()
    expect(parcel.getByText(/Precio de la empresa: \$\s?7\.500/)).toBeInTheDocument()
    expect(parcel.getByRole('link', { name: /^Ver y responder/ })).toBeInTheDocument()

    const exclusive = card('Viaje exclusivo')
    expect(exclusive.getByText(/· pagado/)).toBeInTheDocument()
    expect(exclusive.getByRole('button', { name: 'Ver comprobante' })).toBeInTheDocument()
  })

  it('keeps the history apart, without offering to pay, and comes back to it', async () => {
    server.use(
      lists(
        listed({ status: 'CANCELLED', paymentStatus: 'REFUNDED', upcoming: false }),
        listed({
          code: 'AAAAAAA2',
          offeringName: 'Viaje exclusivo',
          status: 'EXPIRED',
          paymentStatus: 'EXPIRED',
          upcoming: false,
        }),
      ),
      opensHere(() => doorToDoor({ status: 'CANCELLED' })),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    expect(await screen.findByText('No tenés reservas próximas')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Historial 2' }))

    expect(card('Puerta a puerta').getByText(/· devuelto/)).toBeInTheDocument()
    expect(card('Viaje exclusivo').getByText('Vencida')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Pagar/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument()

    await user.click(card('Puerta a puerta').getByRole('link', { name: /^Ver detalle/ }))
    await screen.findByRole('heading', { name: 'Tu reserva' })
    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Mis reservas' }))
    expect(await screen.findByRole('button', { name: 'Historial 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('does not offer to pay once the time is over', async () => {
    server.use(
      lists(
        listed({
          status: 'PENDING_PAYMENT',
          paymentDueAt: '2020-01-01T00:00:00Z',
          paymentStatus: 'PENDING',
        }),
      ),
    )
    renderApp('/mi-reserva')

    expect(await screen.findByText(/verificando el pago/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Pagar/ })).not.toBeInTheDocument()
  })

  it('says what to do when there is none', async () => {
    server.use(noBookings)
    renderApp('/mi-reserva')

    expect(await screen.findByText('No hay reservas en este dispositivo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Hacer una reserva' })).toHaveAttribute('href', '/')
    expect(screen.getByLabelText('Código de reserva')).toBeInTheDocument()
  })

  it('can try again if the list does not load, and still search', async () => {
    let fails = true
    server.use(
      http.get(`${PUBLIC}/bookings`, () =>
        fails ? problem(403, 'Falló.') : HttpResponse.json([listed()]),
      ),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    expect(await screen.findByText(/No pudimos cargar tus reservas/)).toBeInTheDocument()
    expect(screen.getByLabelText('Código de reserva')).toBeInTheDocument()
    fails = false
    await user.click(screen.getByRole('button', { name: 'Probar de nuevo' }))
    expect(await screen.findByRole('article', { name: 'Puerta a puerta' })).toBeInTheDocument()
  })
})

describe('acting on a booking', () => {
  it('cancels a trip after confirming, without asking for the phone', async () => {
    let current = doorToDoor()
    let sentBody: unknown
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sentBody = await request.json()
        current = doorToDoor({ status: 'CANCELLED' })
        return HttpResponse.json(current)
      }),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    const card = await screen.findByRole('article', { name: 'Puerta a puerta' })
    await user.click(within(card).getByRole('button', { name: 'Cancelar reserva' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(within(card).getByText('Cancelada')).toBeInTheDocument())
    expect(within(card).queryByRole('button', { name: 'Cancelar reserva' })).not.toBeInTheDocument()
    expect(sentBody).toEqual({ status: 'CANCELLED' })
  })

  it('accepts the price of a parcel', async () => {
    let current = withParcel(customerParcel({ status: 'QUOTED', quotedPrice: 5000 }))
    let sentBody: unknown
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sentBody = await request.json()
        current = withParcel(customerParcel({ status: 'CONFIRMED', quotedPrice: 5000 }))
        return HttpResponse.json(current)
      }),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    const card = await screen.findByRole('article', { name: /Envío de paquete/ })
    expect(within(card).getByText(/\$\s?5\.000/)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Aceptar precio' }))

    await waitFor(() => expect(within(card).getByText('Confirmada')).toBeInTheDocument())
    expect(sentBody).toEqual({ status: 'CONFIRMED' })
    expect(within(card).getByText('Confirmado').closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('asks before rejecting a price, which cannot be undone', async () => {
    const sent: unknown[] = []
    let current = withParcel(customerParcel({ status: 'QUOTED', quotedPrice: 5000 }))
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sent.push(await request.json())
        current = withParcel(customerParcel({ status: 'REJECTED', quotedPrice: 5000 }))
        return HttpResponse.json(current)
      }),
    )
    const user = userEvent.setup()
    renderApp(`/mi-reserva#codigo=${CODE}`)

    await user.click(await screen.findByRole('button', { name: 'Rechazar' }))
    expect(sent).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Sí, rechazar' }))

    expect(await screen.findByText('Rechazada')).toBeInTheDocument()
    expect(sent).toEqual([{ status: 'REJECTED' }])
    expect(screen.queryByText('Seguimiento')).not.toBeInTheDocument()
  })

  it('uploads parcel photos one by one, in order', async () => {
    const sent: unknown[] = []
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => withParcel(customerParcel({ photoCount: sent.length }))),
      http.post(`${PUBLIC}/parcels/${CODE}/photos`, async ({ request }) => {
        sent.push([...(await request.formData()).keys()])
        return HttpResponse.json({ contentType: 'image/jpeg', sizeBytes: 9 }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    await user.upload(await screen.findByLabelText('Agregar fotos'), [
      jpeg('frente.jpg'),
      jpeg('costado.jpg'),
    ])

    expect(await screen.findByText('2 fotos cargadas.')).toBeInTheDocument()
    expect(sent).toEqual([['photo'], ['photo']])
  })

  it('does not upload files that are not JPG or PNG, nor more than 5 photos', async () => {
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => withParcel(customerParcel({ photoCount: 4 }))),
    )
    const user = userEvent.setup({ applyAccept: false })
    renderApp('/mi-reserva')

    await lookUp(user)
    const input = await screen.findByLabelText('Agregar fotos')
    await user.upload(input, [new File(['x'], 'nota.pdf', { type: 'application/pdf' })])
    expect(await screen.findByRole('alert')).toHaveTextContent(/JPG o PNG/)

    await user.upload(input, [jpeg('a.jpg'), jpeg('b.jpg')])
    expect(await screen.findByRole('alert')).toHaveTextContent('Podés agregar 1 foto más.')
  })

  it('shows the fixed price of an exclusive trip, which can only be cancelled', async () => {
    let current = withTrip()
    let sentBody: unknown
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sentBody = await request.json()
        current = withTrip(customerTrip({ status: 'CANCELLED' }))
        return HttpResponse.json(current)
      }),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    const card = await screen.findByRole('article', { name: /Viaje exclusivo/ })
    expect(within(card).getByText(/08:30/)).toBeInTheDocument()
    expect(within(card).getByText(/\$\s?90\.000/)).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Aceptar precio' })).not.toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Cancelar viaje' }))
    await user.click(within(card).getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(within(card).getByText('Cancelada')).toBeInTheDocument())
    expect(sentBody).toEqual({ status: 'CANCELLED' })
  })

  it('goes back to the search to look up another booking', async () => {
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => doorToDoor()),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    await user.click(
      await within(screen.getByRole('main')).findByRole('link', { name: 'Mis reservas' }),
    )

    expect(await screen.findByRole('button', { name: 'Buscar reserva' })).toBeInTheDocument()
  })
})

describe('a booking this browser has no access to', () => {
  it('only shows its status, and opens it with an access code', async () => {
    let hasAccess = false
    let sentBody: unknown
    server.use(
      csrfHandler,
      noBookings,
      http.get(`${PUBLIC}/bookings/${CODE}`, () =>
        hasAccess
          ? HttpResponse.json(doorToDoor())
          : problem(404, 'No encontramos esa reserva en este dispositivo.'),
      ),
      http.post(`${PUBLIC}/booking-lookups`, () => HttpResponse.json(PUBLIC_VIEW)),
      http.post(`${PUBLIC}/bookings/${CODE}/accesses`, async ({ request }) => {
        sentBody = await request.json()
        hasAccess = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderApp(`/mi-reserva#codigo=${CODE}`)

    const card = await screen.findByRole('article', { name: 'Reserva 33YM ZCEX' })
    expect(within(card).getByText('Falta pagar')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cancelar|Pagar|otro dispositivo/ })).toBeNull()

    await user.click(within(card).getByRole('button', { name: 'Entrar a mi reserva' }))
    expect(await within(card).findByText('Ingresá el código de acceso')).toBeInTheDocument()
    await user.type(within(card).getByLabelText('Código de acceso'), 'k7mq 3xpa')
    await user.click(within(card).getByRole('button', { name: 'Entrar a mi reserva' }))

    expect(await screen.findByRole('article', { name: 'Puerta a puerta' })).toBeInTheDocument()
    expect(sentBody).toEqual({ accessCode: 'K7MQ3XPA' })
  })

  it('explains a wrong or expired access code', async () => {
    const invalid = 'El código de acceso no es correcto o ya venció. Pedí uno nuevo.'
    server.use(
      csrfHandler,
      noBookings,
      notHere,
      http.post(`${PUBLIC}/booking-lookups`, () => HttpResponse.json(PUBLIC_VIEW)),
      http.post(`${PUBLIC}/bookings/${CODE}/accesses`, () => problem(422, invalid)),
    )
    const user = userEvent.setup()
    renderApp(`/mi-reserva#codigo=${CODE}`)

    await user.type(await screen.findByLabelText('Código de acceso'), 'K7MQ3XPA')
    await user.click(screen.getByRole('button', { name: 'Entrar a mi reserva' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(invalid)
  })
})

describe('where a booking can be opened', () => {
  it('gives a code for another device, which is gone when the dialog closes', async () => {
    let issued = 0
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => doorToDoor()),
      http.post(`${PUBLIC}/bookings/${CODE}/access-codes`, () => {
        issued += 1
        return HttpResponse.json(
          { accessCode: 'K7MQ3XPA', expiresAt: new Date(Date.now() + 600_000).toISOString() },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderApp(`/mi-reserva#codigo=${CODE}`)

    await user.click(await screen.findByRole('button', { name: 'Usar en otro dispositivo' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usar en otro dispositivo' })
    expect(issued).toBe(0)
    await user.click(within(dialog).getByRole('button', { name: 'Generar código de acceso' }))

    expect(await within(dialog).findByLabelText('Código de acceso')).toHaveTextContent('K7MQ 3XPA')
    expect(within(dialog).getByText(/Sirve una sola vez, hasta las/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByText('K7MQ 3XPA')).not.toBeInTheDocument()
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain('K7MQ')
  })

  it('forgets it on this device after asking', async () => {
    let forgotten = false
    server.use(
      csrfHandler,
      noBookings,
      opensHere(() => doorToDoor()),
      http.delete(`${PUBLIC}/bookings/${CODE}/accesses/current`, () => {
        forgotten = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp(`/mi-reserva#codigo=${CODE}`)

    await user.click(await screen.findByRole('button', { name: 'Olvidar en este dispositivo' }))
    expect(forgotten).toBe(false)
    await user.click(screen.getByRole('button', { name: 'Sí, olvidar' }))

    expect(await screen.findByText(/ya no se puede abrir en este dispositivo/)).toBeInTheDocument()
    expect(forgotten).toBe(true)
    expect(router.state.location.hash).toBe('')
  })
})

describe('time to cancel', () => {
  const until = '2026-12-13T03:00:00'

  async function open(found: CustomerBooking) {
    server.use(
      noBookings,
      opensHere(() => found),
      http.get(PUBLIC, () => HttpResponse.json({ ...company, whatsapp: '2475408616' })),
    )
    renderApp(`/mi-reserva#codigo=${CODE}`)
    return within(await screen.findByRole('article'))
  }

  beforeEach(freezeToday)

  it('says until when a confirmed booking can be cancelled', async () => {
    const card = await open({ ...doorToDoor(), cancellation: { until, isOver: false } })

    expect(
      card.getByText(/Podés cancelarla desde acá hasta las 03:00 del domingo 13\/12\/2026/),
    ).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Cancelar reserva' })).toBeInTheDocument()
  })

  it.each([
    ['a trip', doorToDoor()],
    ['a parcel', withParcel(customerParcel({ status: 'CONFIRMED' }))],
    ['an exclusive trip', withTrip()],
  ])('shows how to reach the company once it is over: %s', async (_, found) => {
    const card = await open({
      ...found,
      booking: { ...found.booking, status: 'CONFIRMED' },
      cancellation: { until, isOver: true },
    })

    expect(card.getByText(/para cancelarla, comunicate con la empresa/)).toBeInTheDocument()
    expect(await card.findByRole('link', { name: 'WhatsApp 2475408616' })).toBeInTheDocument()
    expect(card.queryByRole('button', { name: /^Cancelar/ })).not.toBeInTheDocument()
  })

  it('warns before confirming when only the company could cancel it then', async () => {
    const card = await open({
      ...doorToDoor({ status: 'PENDING_PAYMENT' }),
      cancellation: { until: '2026-12-09T03:00:00', isOver: false },
    })

    expect(
      card.getByText('Una vez confirmada, solo la empresa puede cancelarla.'),
    ).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Cancelar reserva' })).toBeInTheDocument()
  })
})
