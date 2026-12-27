import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import {
  calendarDays,
  created,
  fillCustomer,
  freezeToday,
  openDay,
  PUBLIC,
  SENT_CUSTOMER,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Slot } from '../catalog'

const slot: Slot = {
  id: 10,
  date: '2026-12-14',
  departureTime: '03:00:00',
  routeId: 1,
  route: 'Rojas a Capital',
  freeSeats: 4,
}

/** Monday 14 takes parcels; on Tuesday 15 the company closed its departures. */
const parcelCalendar = http.get(`${PUBLIC}/parcel-calendar`, () =>
  HttpResponse.json(calendarDays(['2026-12-14'], ['2026-12-15'])),
)

async function fillParcelForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: 'Mediano' }))
  await user.type(screen.getByLabelText('¿Qué es?'), 'Caja con ropa')
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
  await user.type(screen.getByLabelText('Quién entrega'), 'Ana Pérez')
  await user.type(screen.getByLabelText('Teléfono de quien entrega'), '2474 111222')
  await user.type(screen.getByLabelText('Quién recibe'), 'Juan Gómez')
  await user.type(screen.getByLabelText('Teléfono de quien recibe'), '11 5555 6666')
  await fillCustomer(user)
}

describe('parcel request', () => {
  beforeEach(freezeToday)

  it('paints the days whose departures no longer take parcels in red', async () => {
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    const closed = await screen.findByRole('button', { name: 'martes 15 de diciembre, sin lugar' })
    await user.click(closed)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // The departure may close while the customer looks at the calendar.
    const monday = await openDay(user, 'lunes 14 de diciembre')
    expect(
      within(monday).getByText('Ese día ya no se reciben paquetes. Elegí otro día.'),
    ).toBeInTheDocument()
  })

  it('requests a quote on a departure and shows the booking code', async () => {
    let sentBody: unknown
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json([slot])),
      http.post(`${PUBLIC}/parcels`, async ({ request }) => {
        sentBody = await request.json()
        return HttpResponse.json(created('PARCEL', { offeringName: 'Paquetería' }), { status: 201 })
      }),
      http.get(`${PUBLIC}/offerings`, () =>
        HttpResponse.json([{ id: 2, code: 'PARCEL', name: 'Paquetería', pricingMode: 'QUOTED' }]),
      ),
      http.get(`${PUBLIC}/offerings/2/rates`, () =>
        HttpResponse.json([
          {
            variant: 'SMALL',
            routeId: null,
            amount: 3000,
            currency: 'ARS',
            validFrom: '2026-12-01',
          },
          {
            variant: 'MEDIUM',
            routeId: null,
            amount: 5000,
            currency: 'ARS',
            validFrom: '2026-12-01',
          },
        ]),
      ),
      csrfHandler,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/enviar-paquete')

    await openDay(user, 'lunes 14 de diciembre')
    expect(
      await screen.findByText(/Precio base: Chico \$\s?3\.000 · Mediano \$\s?5\.000\./),
    ).toBeInTheDocument()
    await fillParcelForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(screen.getByText(/podés agregar fotos del paquete desde Mi reserva/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(sentBody).toEqual({
      slotId: 10,
      type: 'SHIPMENT',
      size: 'MEDIUM',
      description: 'Caja con ropa',
      originAddress: 'San Martín 123',
      destinationAddress: 'Corrientes 456',
      cashEnvelope: false,
      senderName: 'Ana Pérez',
      senderPhone: '2474 111222',
      recipientName: 'Juan Gómez',
      recipientPhone: '11 5555 6666',
      customer: SENT_CUSTOMER,
    })
  })

  it('asks for the amount of a cash envelope and sends it as a number', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json([slot])),
      http.post(`${PUBLIC}/parcels`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(created('PARCEL'), { status: 201 })
      }),
      csrfHandler,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await openDay(user, 'lunes 14 de diciembre')
    await fillParcelForm(user)
    await user.click(screen.getByLabelText('Es un sobre con dinero'))
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByLabelText('Monto del sobre')).toHaveAccessibleDescription(
      /Indicá el monto del sobre/,
    )

    await user.type(screen.getByLabelText('Monto del sobre'), '50000,50')
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    await screen.findByLabelText('Código de reserva')
    expect(sentBody.cashEnvelope).toBe(true)
    expect(sentBody.declaredAmount).toBe(50000.5)
  })

  it('validates the required fields before calling the backend', async () => {
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json([slot])),
      csrfHandler,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await openDay(user, 'lunes 14 de diciembre')
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByText('Elegí el tamaño')).toBeInTheDocument()
    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument()
    expect(screen.getByText('El nombre de quien recibe es obligatorio')).toBeInTheDocument()
  })

  it('shows the backend error, for example on a blocked day', async () => {
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json([slot])),
      http.post(`${PUBLIC}/parcels`, () => problem(422, 'Ese día no se reciben paquetes.')),
      csrfHandler,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await openDay(user, 'lunes 14 de diciembre')
    await fillParcelForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese día no se reciben paquetes.')
  })
})
