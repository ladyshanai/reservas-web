import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { leaveSite } from '../../shared/routing/leaveSite'
import { company, csrfHandler, problem } from '../../test/handlers'
import {
  bookingSummary,
  CODE,
  ONLINE_ONLY,
  optionsOf,
  PENDING_PAYMENT,
  PHONE,
  PUBLIC,
} from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import type { PaymentDetails, PaymentOptions } from '../../shared/booking/paymentMethods'

const EMAIL = 'ana@example.com'
const pending = bookingSummary({
  ...PENDING_PAYMENT,
  customer: { name: 'Ana Pérez', phone: PHONE, email: EMAIL },
})
const MERCADO_PAGO_PAGE = 'https://www.mercadopago.com.ar/checkout/v1/redirect?order_id=ORD1'

vi.mock('../../shared/routing/leaveSite', () => ({
  leaveSite: vi.fn(() => new Promise<void>(() => {})),
}))

function lookupAnswers(status: 'PENDING_PAYMENT' | 'CONFIRMED') {
  return http.get(`${PUBLIC}/bookings/${CODE}`, () =>
    HttpResponse.json({
      kind: 'DOOR_TO_DOOR',
      booking: { ...pending, status },
      paymentOptions: optionsOf({ ...pending, status }),
      transfer: {
        originAddress: 'San Martín 123',
        destinationAddress: 'Aeroparque',
        flightCode: null,
      },
    }),
  )
}

async function openMyBooking() {
  const user = userEvent.setup()
  const rendered = renderApp(`/mi-reserva#codigo=${CODE}`)
  return { user, ...rendered }
}

describe('paying a booking', () => {
  beforeEach(() => {
    server.use(http.get(`${PUBLIC}/bookings`, () => HttpResponse.json([])))
  })

  it('pays from Mi reserva and comes back to a confirmed booking', async () => {
    let checkoutBody: unknown
    let confirmations = 0
    let paid = false
    server.use(
      csrfHandler,
      http.get(`${PUBLIC}/bookings/${CODE}`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: { ...pending, status: paid ? 'CONFIRMED' : 'PENDING_PAYMENT' },
          paymentOptions: paid ? null : ONLINE_ONLY,
          transfer: {
            originAddress: 'San Martín 123',
            destinationAddress: 'Aeroparque',
            flightCode: null,
          },
        }),
      ),
      http.post(`${PUBLIC}/bookings/${CODE}/checkouts`, async ({ request }) => {
        checkoutBody = await request.json()
        return HttpResponse.json({ checkoutUrl: `/pago/resultado?codigo=${CODE}` }, { status: 201 })
      }),
      http.post(`${PUBLIC}/bookings/${CODE}/payment-confirmations`, () => {
        confirmations++
        paid = true
        return HttpResponse.json({ bookingCode: CODE, status: 'CONFIRMED' })
      }),
    )
    const { user, router } = await openMyBooking()

    expect(await screen.findByText(/Falta pagar/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pagar con Mercado Pago' }))

    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/pago/resultado')
    expect(screen.getByLabelText('Código de reserva')).toHaveTextContent('33YM ZCEX')
    expect(screen.getByRole('button', { name: 'Ver comprobante' })).toBeInTheDocument()
    expect(checkoutBody).toEqual({})
    expect(confirmations).toBe(1)

    await user.click(screen.getByRole('link', { name: 'Ver mi reserva' }))
    expect(await screen.findByText('Confirmada')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Pagar con Mercado Pago' })).not.toBeInTheDocument()
  })

  it('goes to the page of Mercado Pago, once per double click', async () => {
    let checkouts = 0
    server.use(
      csrfHandler,
      lookupAnswers('PENDING_PAYMENT'),
      http.post(`${PUBLIC}/bookings/${CODE}/checkouts`, () => {
        checkouts++
        return HttpResponse.json({ checkoutUrl: MERCADO_PAGO_PAGE }, { status: 201 })
      }),
    )
    const { user } = await openMyBooking()

    await user.dblClick(await screen.findByRole('button', { name: 'Pagar con Mercado Pago' }))

    await waitFor(() => expect(leaveSite).toHaveBeenCalledExactlyOnceWith(MERCADO_PAGO_PAGE))
    expect(checkouts).toBe(1)
  })

  it('asks for an email only if the booking has none', async () => {
    let checkoutBody: unknown
    server.use(
      csrfHandler,
      http.get(`${PUBLIC}/bookings/${CODE}`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: bookingSummary(PENDING_PAYMENT),
          paymentOptions: ONLINE_ONLY,
          transfer: { originAddress: 'Rojas', destinationAddress: 'CABA', flightCode: null },
        }),
      ),
      http.post(`${PUBLIC}/bookings/${CODE}/checkouts`, async ({ request }) => {
        checkoutBody = await request.json()
        return HttpResponse.json({ checkoutUrl: MERCADO_PAGO_PAGE }, { status: 201 })
      }),
    )
    const { user } = await openMyBooking()
    const pay = await screen.findByRole('button', { name: 'Pagar con Mercado Pago' })

    await user.click(pay)
    expect(
      await screen.findByText('Ingresá un email para recibir el comprobante'),
    ).toBeInTheDocument()
    expect(checkoutBody).toBeUndefined()

    await user.type(screen.getByLabelText('Email para el comprobante'), EMAIL)
    await user.click(pay)
    await waitFor(() => expect(checkoutBody).toEqual({ email: EMAIL }))
  })

  it('tells that a payment is under review and lets ask again', async () => {
    let status = 'PENDING_PAYMENT'
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/bookings/${CODE}/payment-confirmations`, () =>
        HttpResponse.json({ bookingCode: CODE, status }),
      ),
    )
    const user = userEvent.setup()
    renderApp(`/pago/resultado?codigo=${CODE}`)
    expect(
      await screen.findByRole('heading', { name: 'Tu pago está en revisión' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('¡Pago aprobado!')).not.toBeInTheDocument()

    status = 'CONFIRMED'
    await user.click(screen.getByRole('button', { name: 'Consultar de nuevo' }))
    expect(await screen.findByRole('heading', { name: '¡Pago aprobado!' })).toBeInTheDocument()
  })

  it('sends the customer to the company if there is no way to pay left', async () => {
    server.use(
      http.get(`${PUBLIC}/bookings/${CODE}`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: pending,
          paymentOptions: { online: false, transfer: null, cash: null },
          transfer: { originAddress: 'A', destinationAddress: 'B', flightCode: null },
        }),
      ),
    )
    await openMyBooking()

    expect(await screen.findByText(/Por ahora no se puede pagar online/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pagar con/ })).not.toBeInTheDocument()
  })

  it('never leaves the site for a payment page it does not know', async () => {
    server.use(
      csrfHandler,
      lookupAnswers('PENDING_PAYMENT'),
      http.post(`${PUBLIC}/bookings/${CODE}/checkouts`, () =>
        HttpResponse.json({ checkoutUrl: 'https://evil.example/pay' }, { status: 201 }),
      ),
    )
    const { user, router } = await openMyBooking()

    await user.click(await screen.findByRole('button', { name: 'Pagar con Mercado Pago' }))

    expect(await screen.findByText(/No pudimos abrir la página de pago/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
    expect(leaveSite).not.toHaveBeenCalled()
  })

  it('shows why a payment could not be confirmed', async () => {
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/bookings/${CODE}/payment-confirmations`, () =>
        problem(422, 'Se venció el tiempo para pagar. Hacé una nueva reserva.'),
      ),
    )
    renderApp(`/pago/resultado?codigo=${CODE}`)

    expect(
      await screen.findByRole('heading', { name: 'No pudimos confirmar el pago' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Se venció el tiempo para pagar. Hacé una nueva reserva.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver mi reserva' })).toHaveAttribute(
      'href',
      `/mi-reserva#codigo=${CODE}`,
    )
  })

  it('in another browser it does not guess: it sends to the public status', async () => {
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/bookings/${CODE}/payment-confirmations`, () =>
        problem(404, 'No encontramos esa reserva en este dispositivo.'),
      ),
    )
    renderApp(`/pago/resultado?codigo=${CODE}`)

    expect(
      await screen.findByRole('heading', { name: 'Seguí desde donde reservaste' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Pago aprobado|No pudimos confirmar/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver mi reserva' })).toHaveAttribute(
      'href',
      `/mi-reserva#codigo=${CODE}`,
    )
  })

  it('a paid booking cancelled later is not shown as good news', async () => {
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/bookings/${CODE}/payment-confirmations`, () =>
        HttpResponse.json({ bookingCode: CODE, status: 'CANCELLED' }),
      ),
    )
    renderApp(`/pago/resultado?codigo=${CODE}`)

    expect(
      await screen.findByRole('heading', { name: 'Esta reserva ya no está activa' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('¡Pago aprobado!')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver comprobante' })).not.toBeInTheDocument()
  })

  it('asks for nothing without a booking code', async () => {
    renderApp('/pago/resultado')

    expect(await screen.findByText('Falta el código de la reserva.')).toBeInTheDocument()
  })

  it('a confirmed booking does not ask for a payment', async () => {
    server.use(csrfHandler, lookupAnswers('CONFIRMED'))
    await openMyBooking()

    expect(await screen.findByText('Confirmada')).toBeInTheDocument()
    expect(screen.queryByText(/Falta pagar/)).not.toBeInTheDocument()
  })
})

describe('paying the company directly', () => {
  const noDetails: PaymentDetails = { instructions: null, holder: null, alias: null, account: null }
  const account: PaymentDetails = {
    instructions: 'Mandanos el comprobante',
    holder: 'Carlos Sosa',
    alias: 'viajes.rojas',
    account: '0000003100010000000009',
  }

  async function openPrompt(paymentOptions: PaymentOptions) {
    server.use(
      csrfHandler,
      http.get(`${PUBLIC}`, () => HttpResponse.json({ ...company, whatsapp: '2474400000' })),
      http.get(`${PUBLIC}/bookings/${CODE}`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: pending,
          paymentOptions,
          transfer: { originAddress: 'Rojas', destinationAddress: 'Aeroparque', flightCode: null },
        }),
      ),
    )
    const { user } = await openMyBooking()
    return { user, prompt: within(await screen.findByRole('region', { name: 'Pago' })) }
  }

  it('shows where to transfer, copies it and sends the receipt', async () => {
    const { user, prompt } = await openPrompt({ online: false, transfer: account, cash: null })

    expect(prompt.getByText('Carlos Sosa')).toBeInTheDocument()
    expect(prompt.getByText('0000003100010000000009')).toBeInTheDocument()
    expect(prompt.getByText('Mandanos el comprobante')).toBeInTheDocument()
    expect(
      prompt.getByText('La reserva se confirma cuando la empresa registra el pago.'),
    ).toBeInTheDocument()
    expect(prompt.queryByRole('button', { name: 'Pagar con Mercado Pago' })).not.toBeInTheDocument()

    await user.click(prompt.getByRole('button', { name: 'Copiar alias' }))
    expect(await prompt.findByText('Copiado')).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe('viajes.rojas')

    const chat = await prompt.findByRole('link', { name: 'Mandar el comprobante' })
    expect(decodeURIComponent(chat.getAttribute('href') ?? '')).toMatch(
      /^https:\/\/wa\.me\/\d+\?text=Hola, te mando el comprobante de la reserva 33YM ZCEX\.$/,
    )
  })

  it('says how to pay in cash, and still lets pay online', async () => {
    const { prompt } = await openPrompt({ online: true, transfer: null, cash: noDetails })

    expect(prompt.getByText('Efectivo')).toBeInTheDocument()
    expect(prompt.getByText(/También podés pagar ahora/)).toBeInTheDocument()
    expect(prompt.getByText(/acordar dónde pagar/)).toBeInTheDocument()
    expect(prompt.getByRole('button', { name: 'Pagar con Mercado Pago' })).toBeInTheDocument()
  })

  it('asks for the account when the company took it off', async () => {
    const { prompt } = await openPrompt({ online: false, transfer: noDetails, cash: null })

    expect(prompt.getByText('Pedile a la empresa los datos para transferir.')).toBeInTheDocument()
  })
})
