import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  csrfHandler,
  customer,
  loggedInAs,
  noExclusiveTrips,
  problem,
} from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { Slot } from '../catalog'
import type { Parcel } from './types'

const slot: Slot = {
  id: 10,
  date: '2026-12-14',
  departureTime: '03:00:00',
  route: 'Rojas a Capital',
  freeSeats: 4,
}

function parcel(overrides: Partial<Parcel> = {}): Parcel {
  return {
    id: 7,
    bookingId: 70,
    status: 'REQUESTED',
    type: 'SHIPMENT',
    date: '2026-12-14',
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    originAddress: 'San Martín 123',
    destinationAddress: 'Corrientes 456',
    description: 'Caja con ropa',
    size: 'MEDIUM',
    cashEnvelope: false,
    declaredAmount: null,
    senderName: 'Ana Pérez',
    senderPhone: '2474 111222',
    recipientName: 'Juan Gómez',
    recipientPhone: '11 5555 6666',
    quotedPrice: null,
    photoIds: [],
    ...overrides,
  }
}

/** Customer with no trips and the given parcels; overrides go BEFORE these (first match wins). */
function myBookingsHandlers(parcels: () => Parcel[]) {
  return [
    loggedInAs(customer),
    csrfHandler,
    noExclusiveTrips,
    http.get(`${API}/parcels`, () => HttpResponse.json(parcels())),
    http.get(`${API}/bookings`, () =>
      HttpResponse.json(
        parcels().map((item) => ({
          id: item.bookingId,
          offeringName: 'Paquetería',
          date: item.date,
          departureTime: item.departureTime,
          route: item.route,
          seats: 0,
          status: item.status,
          appliedPrice: item.quotedPrice,
        })),
      ),
    ),
  ]
}

function jpeg(name: string): File {
  return new File(['fake-jpeg'], name, { type: 'image/jpeg' })
}

async function fillParcelForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('radio', { name: 'Mediano' }))
  await user.type(screen.getByLabelText('¿Qué es?'), 'Caja con ropa')
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
  await user.type(screen.getByLabelText('Teléfono de quien entrega'), '2474 111222')
  await user.type(screen.getByLabelText('Quién recibe'), 'Juan Gómez')
  await user.type(screen.getByLabelText('Teléfono de quien recibe'), '11 5555 6666')
}

describe('parcel request', () => {
  it('requests a quote on a departure and lands on "Mis reservas"', async () => {
    let sentBody: unknown
    let created = false
    server.use(
      http.get(`${API}/parcels/slots`, () => HttpResponse.json([slot])),
      http.post(`${API}/parcels`, async ({ request }) => {
        sentBody = await request.json()
        created = true
        return HttpResponse.json(parcel(), { status: 201 })
      }),
      ...myBookingsHandlers(() => (created ? [parcel()] : [])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/enviar-paquete')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    // The customer is pre-filled as the one who hands it over.
    expect(screen.getByLabelText('Quién entrega')).toHaveValue('Ana Pérez')
    await fillParcelForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByText(/Pedido enviado/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mis-reservas')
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
    })
    // The parcel is shown once, in its own section, not again among the trips.
    expect(await screen.findAllByRole('article')).toHaveLength(1)
  })

  it('asks for the amount of a cash envelope and sends it as a number', async () => {
    let sentBody: Record<string, unknown> = {}
    server.use(
      http.get(`${API}/parcels/slots`, () => HttpResponse.json([slot])),
      http.post(`${API}/parcels`, async ({ request }) => {
        sentBody = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(parcel({ cashEnvelope: true, declaredAmount: 50000.5 }), {
          status: 201,
        })
      }),
      ...myBookingsHandlers(() => []),
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await fillParcelForm(user)
    await user.click(screen.getByLabelText('Es un sobre con dinero'))
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByLabelText('Monto del sobre')).toHaveAccessibleDescription(
      /Indicá el monto del sobre/,
    )

    await user.type(screen.getByLabelText('Monto del sobre'), '50000,50')
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    await screen.findByText(/Pedido enviado/)
    expect(sentBody.cashEnvelope).toBe(true)
    expect(sentBody.declaredAmount).toBe(50000.5)
  })

  it('validates the required fields before calling the backend', async () => {
    server.use(
      http.get(`${API}/parcels/slots`, () => HttpResponse.json([slot])),
      ...myBookingsHandlers(() => []),
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByText('Elegí el tamaño')).toBeInTheDocument()
    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument()
    expect(screen.getByText('El nombre de quien recibe es obligatorio')).toBeInTheDocument()
  })

  it('shows the backend error, for example on a blocked day', async () => {
    server.use(
      http.get(`${API}/parcels/slots`, () => HttpResponse.json([slot])),
      http.post(`${API}/parcels`, () => problem(422, 'Ese día no se reciben paquetes.')),
      ...myBookingsHandlers(() => []),
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await user.click(await screen.findByRole('button', { name: /03:00 · Rojas a Capital/ }))
    await fillParcelForm(user)
    await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ese día no se reciben paquetes.')
  })
})

describe('parcel follow-up', () => {
  it('uploads photos one by one as multipart "photo" fields', async () => {
    const received: string[] = []
    let photoIds: number[] = []
    server.use(
      http.post(`${API}/parcels/7/photos`, async ({ request }) => {
        const form = await request.formData()
        const photo = form.get('photo')
        // The file name does not survive jsdom -> Node in tests; the field and its content do.
        received.push(photo && typeof photo !== 'string' ? photo.type || 'file' : 'missing')
        photoIds = [...photoIds, photoIds.length + 1]
        return HttpResponse.json(
          { id: photoIds.length, contentType: 'image/jpeg', sizeBytes: 9 },
          { status: 201 },
        )
      }),
      ...myBookingsHandlers(() => [parcel({ photoIds })]),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    const input = await screen.findByLabelText('Agregar fotos')
    await user.upload(input, [jpeg('frente.jpg'), jpeg('costado.jpg')])

    expect(await screen.findByRole('img', { name: 'Foto 2 del paquete' })).toHaveAttribute(
      'src',
      '/api/v1/parcels/7/photos/2',
    )
    expect(received).toHaveLength(2)
    expect(received).not.toContain('missing')
  })

  it('does not upload files that are not JPG or PNG', async () => {
    let uploads = 0
    server.use(
      http.post(`${API}/parcels/7/photos`, () => {
        uploads += 1
        return HttpResponse.json({}, { status: 201 })
      }),
      ...myBookingsHandlers(() => [parcel()]),
    )
    const user = userEvent.setup({ applyAccept: false })
    renderApp('/mis-reservas')

    await user.upload(
      await screen.findByLabelText('Agregar fotos'),
      new File(['gif'], 'animacion.gif', { type: 'image/gif' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '"animacion.gif" no es una foto JPG o PNG.',
    )
    expect(uploads).toBe(0)
  })

  it('does not allow more than 5 photos in total', async () => {
    server.use(...myBookingsHandlers(() => [parcel({ photoIds: [1, 2, 3, 4] })]))
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    await user.upload(await screen.findByLabelText('Agregar fotos'), [jpeg('a.jpg'), jpeg('b.jpg')])

    expect(await screen.findByRole('alert')).toHaveTextContent('Podés agregar 1 foto más.')
  })

  it('accepts the quote', async () => {
    let status: Parcel['status'] = 'QUOTED'
    let decision: unknown
    server.use(
      http.patch(`${API}/parcels/7`, async ({ request }) => {
        decision = await request.json()
        status = 'CONFIRMED'
        return HttpResponse.json(parcel({ status, quotedPrice: 8000 }))
      }),
      ...myBookingsHandlers(() => [parcel({ status, quotedPrice: 8000 })]),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    const card = await screen.findByRole('article')
    expect(within(card).getByText(/Precio:/)).toHaveTextContent(/\$\s?8\.000/)
    // Photos can only be added before the quote.
    expect(within(card).queryByLabelText('Agregar fotos')).not.toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Aceptar precio' }))

    await waitFor(() => expect(within(card).getByText('Confirmada')).toBeInTheDocument())
    expect(decision).toEqual({ status: 'CONFIRMED' })
  })

  it('cancels a request after confirming', async () => {
    let decision: unknown
    server.use(
      http.patch(`${API}/parcels/7`, async ({ request }) => {
        decision = await request.json()
        return HttpResponse.json(parcel({ status: 'CANCELLED' }))
      }),
      ...myBookingsHandlers(() => [parcel()]),
    )
    const user = userEvent.setup()
    renderApp('/mis-reservas')

    await user.click(await screen.findByRole('button', { name: 'Cancelar envío' }))
    await user.click(screen.getByRole('button', { name: 'Sí, cancelar' }))

    await waitFor(() => expect(decision).toEqual({ status: 'CANCELLED' }))
  })
})
