import { screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { anonymous, csrfHandler, problem } from '../../test/handlers'
import {
  bookingSummary,
  calendarDays,
  CODE,
  created,
  freezeToday,
  openDay,
  parcelFixture,
  PHONE,
  PUBLIC,
  tripFixture,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { CustomerBooking } from './types'

const NOT_FOUND = 'No encontramos una reserva con ese código y teléfono.'

function doorToDoor(overrides: Partial<CustomerBooking['booking']> = {}): CustomerBooking {
  return {
    kind: 'DOOR_TO_DOOR',
    booking: bookingSummary(overrides),
    transfer: {
      originAddress: 'San Martín 123',
      destinationAddress: 'Aeroparque',
      flightCode: null,
    },
    parcel: null,
    exclusiveTrip: null,
  }
}

function withParcel(parcel = parcelFixture()): CustomerBooking {
  return {
    kind: 'PARCEL',
    booking: bookingSummary({ offeringName: 'Paquetería', status: parcel.status, seats: 0 }),
    transfer: null,
    parcel,
    exclusiveTrip: null,
  }
}

function withTrip(trip = tripFixture()): CustomerBooking {
  return {
    kind: 'EXCLUSIVE_TRIP',
    booking: bookingSummary({ offeringName: 'Viaje exclusivo', status: trip.status }),
    transfer: null,
    parcel: null,
    exclusiveTrip: trip,
  }
}

/** Answers the lookup with whatever `current` returns at that moment. */
function lookupReturns(current: () => CustomerBooking, onBody?: (body: unknown) => void) {
  return http.post(`${PUBLIC}/booking-lookups`, async ({ request }) => {
    onBody?.(await request.json())
    return HttpResponse.json(current())
  })
}

async function lookUp(user: UserEvent, code = CODE, phone = PHONE) {
  await user.type(await screen.findByLabelText('Código de reserva'), code)
  await user.type(screen.getByLabelText('Teléfono'), phone)
  await user.click(screen.getByRole('button', { name: 'Buscar reserva' }))
}

function jpeg(name: string): File {
  return new File(['fake-jpeg'], name, { type: 'image/jpeg' })
}

describe('looking up a booking', () => {
  it('finds it with the code written in any format and the phone', async () => {
    let sentBody: unknown
    server.use(
      csrfHandler,
      lookupReturns(
        () => doorToDoor(),
        (body) => (sentBody = body),
      ),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user, '33ym-zcex', '2474 55-1234')

    const card = await screen.findByRole('article', { name: 'Puerta a puerta' })
    expect(within(card).getByText('33YM ZCEX')).toBeInTheDocument()
    expect(within(card).getByText(/San Martín 123 → Aeroparque/)).toBeInTheDocument()
    expect(within(card).getByText('Confirmada')).toBeInTheDocument()
    expect(sentBody).toEqual({ code: CODE, phone: '2474 55-1234' })
  })

  it('explains how to write the phone, as when booking, and sends it as typed', async () => {
    let sentBody: unknown
    server.use(
      csrfHandler,
      lookupReturns(
        () => doorToDoor(),
        (body) => (sentBody = body),
      ),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    expect(await screen.findByLabelText('Teléfono')).toHaveAccessibleDescription(
      /Celular con código de área, sin 0 ni 15.*El mismo que dejaste al reservar/,
    )
    await lookUp(user, CODE, '+54 9 2474 15 55-1234')

    await screen.findByRole('article', { name: 'Puerta a puerta' })
    expect(sentBody).toEqual({ code: CODE, phone: '+54 9 2474 15 55-1234' })
  })

  it('shows the same message for a wrong code or phone, and asks again on retry', async () => {
    let attempts = 0
    server.use(
      csrfHandler,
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
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user, 'ABC', '2474551234')

    expect(await screen.findByText('El código tiene 8 letras y números')).toBeInTheDocument()
  })

  it('shows the block after too many failed attempts', async () => {
    server.use(
      csrfHandler,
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
    let sentBody: unknown
    server.use(
      csrfHandler,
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
          { variant: 'STANDARD', amount: 90000, currency: 'ARS', validFrom: '2026-12-01' },
        ]),
      ),
      http.post(`${PUBLIC}/exclusive-trips`, () =>
        HttpResponse.json(created('EXCLUSIVE_TRIP', { offeringName: 'Viaje exclusivo' }), {
          status: 201,
        }),
      ),
      lookupReturns(
        () => withTrip(),
        (body) => (sentBody = body),
      ),
    )
    const user = userEvent.setup()
    freezeToday()
    const { router } = renderApp('/viaje-exclusivo')

    await openDay(user, 'martes 15 de diciembre')
    await user.type(screen.getByLabelText('Horario deseado'), '08:30')
    await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
    await user.type(screen.getByLabelText('Dirección de destino'), 'Ezeiza')
    await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
    await user.type(screen.getByLabelText('Teléfono'), '2474 55-1234')
    await user.click(screen.getByRole('button', { name: 'Reservar y pagar' }))
    await user.click(await screen.findByRole('link', { name: 'Ver mi reserva' }))

    expect(await screen.findByRole('article', { name: /Viaje exclusivo/ })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
    expect(sentBody).toEqual({ code: CODE, phone: PHONE })
  })

  it('sends to the lookup page when the confirmation is opened directly', async () => {
    const { router } = renderApp('/reserva-confirmada')

    expect(await screen.findByLabelText('Código de reserva')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
  })

  it('offers "Mi reserva" in the header of the public pages', async () => {
    server.use(anonymous)
    renderApp('/')

    expect(await screen.findByRole('link', { name: 'Mi reserva' })).toHaveAttribute(
      'href',
      '/mi-reserva',
    )
  })
})

describe('acting on a booking', () => {
  it('cancels a trip after confirming, with the code and phone', async () => {
    let current = doorToDoor()
    let sentBody: unknown
    server.use(
      csrfHandler,
      lookupReturns(() => current),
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
    expect(sentBody).toEqual({ phone: PHONE, status: 'CANCELLED' })
  })

  it('accepts the price of a parcel', async () => {
    let current = withParcel(parcelFixture({ status: 'QUOTED', quotedPrice: 5000 }))
    let sentBody: unknown
    server.use(
      csrfHandler,
      lookupReturns(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sentBody = await request.json()
        current = withParcel(parcelFixture({ status: 'CONFIRMED', quotedPrice: 5000 }))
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
    expect(sentBody).toEqual({ phone: PHONE, status: 'CONFIRMED' })
  })

  it('uploads parcel photos one by one, each with the phone', async () => {
    const phones: unknown[] = []
    let photoIds: number[] = []
    server.use(
      csrfHandler,
      lookupReturns(() => withParcel(parcelFixture({ photoIds }))),
      http.post(`${PUBLIC}/parcels/${CODE}/photos`, async ({ request }) => {
        const form = await request.formData()
        phones.push(form.get('phone'))
        photoIds = [...photoIds, photoIds.length + 1]
        return HttpResponse.json({ id: photoIds.length }, { status: 201 })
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
    expect(phones).toEqual([PHONE, PHONE])
  })

  it('does not upload files that are not JPG or PNG, nor more than 5 photos', async () => {
    server.use(
      csrfHandler,
      lookupReturns(() => withParcel(parcelFixture({ photoIds: [1, 2, 3, 4] }))),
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
      lookupReturns(() => current),
      http.patch(`${PUBLIC}/bookings/${CODE}`, async ({ request }) => {
        sentBody = await request.json()
        current = withTrip(tripFixture({ status: 'CANCELLED' }))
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
    expect(sentBody).toEqual({ phone: PHONE, status: 'CANCELLED' })
  })

  it('goes back to the search to look up another booking', async () => {
    server.use(
      csrfHandler,
      lookupReturns(() => doorToDoor()),
    )
    const user = userEvent.setup()
    renderApp('/mi-reserva')

    await lookUp(user)
    await user.click(await screen.findByRole('button', { name: 'Consultar otra reserva' }))

    expect(screen.getByRole('button', { name: 'Buscar reserva' })).toBeInTheDocument()
  })
})
