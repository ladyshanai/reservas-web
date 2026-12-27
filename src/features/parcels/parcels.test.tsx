import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { csrfHandler, problem } from '../../test/handlers'
import {
  calendarDays,
  chooseDay,
  created,
  fillCustomer,
  freezeToday,
  nextStep,
  PUBLIC,
  SENT_CUSTOMER,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { ParcelSlot } from './types'

const slot: ParcelSlot = {
  id: 10,
  date: '2026-12-14',
  departureTime: '03:00:00',
  routeId: 1,
  route: 'Rojas a Capital',
  takesParcels: true,
}

/** Monday 14 takes parcels; on Tuesday 15 the company closed its departures. */
const parcelCalendar = http.get(`${PUBLIC}/parcel-calendar`, () =>
  HttpResponse.json(calendarDays(['2026-12-14'], ['2026-12-15'])),
)

const parcelRates = [
  http.get(`${PUBLIC}/offerings`, () =>
    HttpResponse.json([{ id: 2, code: 'PARCEL', name: 'Paquetería', pricingMode: 'QUOTED' }]),
  ),
  http.get(`${PUBLIC}/offerings/2/rates`, () =>
    HttpResponse.json(
      [
        { variant: 'SMALL', amount: 3000 },
        { variant: 'MEDIUM', amount: 5000 },
      ].map((rate) => ({ ...rate, routeId: null, currency: 'ARS', validFrom: '2026-12-01' })),
    ),
  ),
]

const jpeg = (name: string) => new File(['x'], name, { type: 'image/jpeg' })

/** Shared handlers; what each request sent ends up in `sent`. */
function parcelHandlers(slots: readonly ParcelSlot[] = [slot]) {
  const sent: Record<string, unknown>[] = []
  return {
    sent,
    handlers: [
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () => HttpResponse.json(slots)),
      http.post(`${PUBLIC}/parcels`, async ({ request }) => {
        sent.push((await request.json()) as Record<string, unknown>)
        return HttpResponse.json(
          created('PARCEL', { offeringName: 'Paquetería', status: 'REQUESTED' }),
          { status: 201 },
        )
      }),
      ...parcelRates,
      csrfHandler,
    ],
  }
}

type User = ReturnType<typeof userEvent.setup>

async function toParcel(user: User) {
  await chooseDay(user, 'lunes 14 de diciembre')
  await screen.findByRole('radio', { checked: true })
  await nextStep(user, '¿Qué llevamos?')
}

async function toContacts(user: User) {
  await toParcel(user)
  await user.click(screen.getByRole('radio', { name: 'Mediano' }))
  await user.type(screen.getByLabelText('¿Qué es?'), 'Caja con ropa')
  await nextStep(user, 'Origen, destino y contactos')
}

async function fillAddresses(user: User) {
  await user.type(screen.getByLabelText('Dirección de origen'), 'San Martín 123')
  await user.type(screen.getByLabelText('Dirección de destino'), 'Corrientes 456')
}

async function fillSender(user: User) {
  await user.type(screen.getByLabelText('Nombre de quien entrega'), 'Luis Sosa')
  await user.type(screen.getByLabelText('Teléfono de quien entrega'), '2474 111222')
}

async function fillRecipient(user: User) {
  await user.type(screen.getByLabelText('Nombre de quien recibe'), 'Juan Gómez')
  await user.type(screen.getByLabelText('Teléfono de quien recibe'), '11 5555 6666')
}

async function toReview(user: User) {
  await toContacts(user)
  await fillCustomer(user)
  await fillAddresses(user)
  await fillRecipient(user)
  await nextStep(user, 'Revisá tu pedido')
}

async function send(user: User) {
  await user.click(screen.getByRole('button', { name: 'Pedir cotización' }))
}

describe('parcel request', () => {
  beforeEach(() => {
    freezeToday()
    URL.createObjectURL = vi.fn(() => 'blob:photo')
    URL.revokeObjectURL = vi.fn()
  })

  it('paints the days whose departures no longer take parcels in red', async () => {
    server.use(
      parcelCalendar,
      http.get(`${PUBLIC}/parcel-slots`, () =>
        HttpResponse.json([{ ...slot, takesParcels: false }]),
      ),
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await user.click(
      await screen.findByRole('button', { name: 'martes 15 de diciembre, completo' }),
    )
    expect(screen.getByText('Elegí un día para ver sus salidas.')).toBeInTheDocument()

    // The departure may close while the customer looks at the calendar.
    await chooseDay(user, 'lunes 14 de diciembre')
    expect(
      await screen.findByText('Ese día ya no se reciben paquetes. Elegí otro día.'),
    ).toBeInTheDocument()
  })

  it('shows the whole day, also the departure closed to parcels', async () => {
    const closed = { ...slot, id: 11, departureTime: '16:00:00', takesParcels: false }
    let asked = ''
    server.use(
      http.get(`${PUBLIC}/parcel-slots`, ({ request }) => {
        asked = new URL(request.url).search
        return HttpResponse.json([slot, closed])
      }),
      ...parcelHandlers().handlers,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await chooseDay(user, 'lunes 14 de diciembre')
    // With a single one that takes parcels there is nothing to choose.
    expect(await screen.findByRole('radio', { name: '03:00 h' })).toBeChecked()
    const full = screen.getByRole('radio', { name: '16:00 h' })
    expect(full).toBeDisabled()
    expect(full).toHaveAccessibleDescription(/Cerrada/)
    expect(asked).toBe('?from=2026-12-14&to=2026-12-14&includeClosed=true')
  })

  it('requests a quote and shows the booking code; who sends it writes their data once', async () => {
    const { sent, handlers } = parcelHandlers()
    server.use(...handlers)
    const user = userEvent.setup()
    const { router } = renderApp('/enviar-paquete')

    await toParcel(user)
    expect(await screen.findByText(/^\$\s?3\.000$/)).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Mediano' })).toHaveAccessibleDescription(
      /Entra en un asiento \$\s?5\.000 Precio base/,
    )
    // Without a price there is nothing to show.
    expect(screen.getByRole('radio', { name: 'Grande' })).toHaveAccessibleDescription(
      /^Ocupa medio baúl\s*$/,
    )
    await user.click(screen.getByRole('radio', { name: 'Mediano' }))
    await user.type(screen.getByLabelText('¿Qué es?'), 'Caja con ropa')
    await nextStep(user, 'Origen, destino y contactos')
    expect(screen.queryByLabelText('Nombre de quien entrega')).not.toBeInTheDocument()
    await fillCustomer(user)
    await fillAddresses(user)
    await fillRecipient(user)
    await nextStep(user, 'Revisá tu pedido')

    expect(screen.getByText(/todavía no una reserva confirmada/)).toBeInTheDocument()
    const places = within(screen.getByRole('group', { name: 'Origen y destino' }))
    expect(places.getByText('Vos')).toBeInTheDocument()
    expect(places.getByText('Juan Gómez, 11 5555 6666')).toBeInTheDocument()
    await send(user)

    expect(await screen.findByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(screen.getByRole('heading', { name: 'Enviamos tu pedido' })).toBeInTheDocument()
    expect(screen.getByText('Todavía no es una reserva confirmada.')).toBeInTheDocument()
    expect(screen.getByText(/podés agregar fotos desde Mis reservas/)).toBeInTheDocument()
    expect(screen.queryByText(/está confirmada/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Guardar comprobante' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/reserva-confirmada')
    expect(sent).toEqual([
      {
        slotId: 10,
        type: 'SHIPMENT',
        size: 'MEDIUM',
        description: 'Caja con ropa',
        originAddress: 'San Martín 123',
        destinationAddress: 'Corrientes 456',
        cashEnvelope: false,
        senderName: SENT_CUSTOMER.name,
        senderPhone: SENT_CUSTOMER.phone,
        recipientName: 'Juan Gómez',
        recipientPhone: '11 5555 6666',
        customer: SENT_CUSTOMER,
      },
    ])
  })

  it('uses the data of who asks as the recipient, and forgets a field that no longer counts', async () => {
    const { sent, handlers } = parcelHandlers()
    server.use(...handlers)
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toContacts(user)
    await user.type(screen.getByLabelText('Nombre de quien recibe'), 'Alguien que ya no va')
    await user.click(screen.getByRole('radio', { name: 'Lo recibo yo' }))
    expect(screen.queryByLabelText('Nombre de quien recibe')).not.toBeInTheDocument()
    await fillSender(user)
    await fillCustomer(user)
    await fillAddresses(user)
    await nextStep(user, 'Revisá tu pedido')
    await send(user)

    await screen.findByLabelText('Código de reserva')
    expect(sent[0]).toMatchObject({
      senderName: 'Luis Sosa',
      senderPhone: '2474 111222',
      recipientName: SENT_CUSTOMER.name,
      recipientPhone: SENT_CUSTOMER.phone,
      customer: SENT_CUSTOMER,
    })
    expect(sent[0]).not.toHaveProperty('requester')
  })

  it('asks for the three people when it is for others', async () => {
    const { sent, handlers } = parcelHandlers()
    server.use(...handlers)
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toContacts(user)
    await user.click(screen.getByRole('radio', { name: 'Lo pido para otras personas' }))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El nombre de quien entrega es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El teléfono de quien recibe es obligatorio')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre y apellido')).toHaveFocus()

    await fillCustomer(user)
    await fillSender(user)
    await fillRecipient(user)
    await fillAddresses(user)
    await nextStep(user, 'Revisá tu pedido')
    await send(user)

    await screen.findByLabelText('Código de reserva')
    expect(sent[0]).toMatchObject({
      senderName: 'Luis Sosa',
      recipientName: 'Juan Gómez',
      customer: SENT_CUSTOMER,
    })
  })

  it('asks for the amount of a cash envelope and sends it as a number', async () => {
    const { sent, handlers } = parcelHandlers()
    server.use(...handlers)
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toReview(user)
    await user.click(screen.getByRole('button', { name: 'Editar Paquete' }))
    await user.click(await screen.findByLabelText('Es un sobre con dinero'))
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    await waitFor(() =>
      expect(screen.getByLabelText('Monto del sobre')).toHaveAccessibleDescription(
        /Indicá el monto del sobre/,
      ),
    )

    await user.type(screen.getByLabelText('Monto del sobre'), '50000,50')
    await nextStep(user, 'Origen, destino y contactos')
    await nextStep(user, 'Revisá tu pedido')
    await send(user)

    await screen.findByLabelText('Código de reserva')
    expect(sent[0]).toMatchObject({ cashEnvelope: true, declaredAmount: 50000.5 })
  })

  it('validates each step before going on', async () => {
    server.use(...parcelHandlers().handlers)
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toParcel(user)
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText('Elegí el tamaño')).toBeInTheDocument()
    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('¿Qué llevamos?')
  })

  it('shows the backend error, for example on a blocked day', async () => {
    server.use(
      http.post(`${PUBLIC}/parcels`, () => problem(422, 'Ese día no se reciben paquetes.')),
      ...parcelHandlers().handlers,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toReview(user)
    await send(user)

    expect(await screen.findByText('Ese día no se reciben paquetes.')).toBeInTheDocument()
  })

  it('uploads the chosen photos after the request, and one that failed can be sent again', async () => {
    const { sent, handlers } = parcelHandlers()
    const uploads: number[] = []
    server.use(
      http.post(`${PUBLIC}/parcels/33YMZCEX/photos`, () => {
        // Never before the parcel exists.
        uploads.push(sent.length)
        return uploads.length === 2
          ? problem(422, 'La foto no es válida.')
          : HttpResponse.json({ contentType: 'image/jpeg', sizeBytes: 9 }, { status: 201 })
      }),
      ...handlers,
    )
    const user = userEvent.setup()
    renderApp('/enviar-paquete')

    await toParcel(user)
    await user.upload(screen.getByLabelText('Agregar fotos'), [
      jpeg('frente.jpg'),
      jpeg('sobra.jpg'),
      jpeg('costado.jpg'),
    ])
    await user.click(await screen.findByRole('button', { name: 'Quitar foto 2' }))
    expect(screen.getAllByRole('img', { name: /^Foto / })).toHaveLength(2)
    await user.click(screen.getByRole('radio', { name: 'Mediano' }))
    await user.type(screen.getByLabelText('¿Qué es?'), 'Caja con ropa')
    await nextStep(user, 'Origen, destino y contactos')
    await fillCustomer(user)
    await fillAddresses(user)
    await fillRecipient(user)
    await nextStep(user, 'Revisá tu pedido')
    expect(uploads).toEqual([])
    await send(user)

    // The code does not wait for the photos.
    expect(await screen.findByLabelText('Código de reserva')).toBeInTheDocument()
    expect(
      await screen.findByText('1 foto no se pudo subir. Tu pedido ya está hecho.'),
    ).toBeInTheDocument()
    expect(screen.getByText('La foto no es válida.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar costado.jpg' }))

    expect(await screen.findByText('Las fotos ya están subidas.')).toBeInTheDocument()
    expect(uploads).toEqual([1, 1, 1])
    expect(sent).toHaveLength(1)
  })

  it('checks the photos when they are chosen', async () => {
    server.use(...parcelHandlers().handlers)
    const user = userEvent.setup({ applyAccept: false })
    renderApp('/enviar-paquete')

    await toParcel(user)
    const input = screen.getByLabelText('Agregar fotos')
    await user.upload(input, [new File(['x'], 'nota.pdf', { type: 'application/pdf' })])
    expect(await screen.findByRole('alert')).toHaveTextContent(/JPG o PNG/)
    await user.upload(input, ['a', 'b', 'c', 'd', 'e', 'f'].map(jpeg))
    expect(await screen.findByRole('alert')).toHaveTextContent('Podés agregar 5 fotos más.')
  })
})
