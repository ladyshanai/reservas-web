import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { leaveSite } from '../../shared/routing/leaveSite'
import { csrfHandler, problem } from '../../test/handlers'
import { bookingSummary, CODE, PENDING_PAYMENT, PHONE, PUBLIC } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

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
  return http.post(`${PUBLIC}/booking-lookups`, () =>
    HttpResponse.json({
      kind: 'DOOR_TO_DOOR',
      booking: { ...pending, status },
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
  const rendered = renderApp('/mi-reserva')
  await user.type(screen.getByLabelText('Código de reserva'), CODE)
  await user.type(screen.getByLabelText('Teléfono'), PHONE)
  await user.click(screen.getByRole('button', { name: 'Buscar reserva' }))
  return { user, ...rendered }
}

describe('paying a booking', () => {
  it('pays from Mi reserva and comes back to a confirmed booking', async () => {
    let checkoutBody: unknown
    let confirmations = 0
    let paid = false
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/booking-lookups`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: { ...pending, status: paid ? 'CONFIRMED' : 'PENDING_PAYMENT' },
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
    expect(checkoutBody).toEqual({ phone: PHONE })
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
      http.post(`${PUBLIC}/booking-lookups`, () =>
        HttpResponse.json({
          kind: 'DOOR_TO_DOOR',
          booking: bookingSummary(PENDING_PAYMENT),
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
    await waitFor(() => expect(checkoutBody).toEqual({ phone: PHONE, email: EMAIL }))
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
      '/mi-reserva',
    )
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
