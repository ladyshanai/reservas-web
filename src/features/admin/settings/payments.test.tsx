import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { leaveSite } from '../../../shared/routing/leaveSite'
import { API, admin, csrfHandler, loggedInAs, problem } from '../../../test/handlers'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import { isConnectionPage } from './connectionTarget'
import type { PaymentAccount, PaymentMethodSettings } from './types'

vi.mock('../../../shared/routing/leaveSite', () => ({
  leaveSite: vi.fn(() => new Promise<void>(() => {})),
}))

const PATH = '/admin/configuracion/pagos'

const online: PaymentMethodSettings = {
  method: 'ONLINE',
  enabled: true,
  available: true,
  instructions: null,
  holder: null,
  alias: null,
  account: null,
  updatedAt: null,
  updatedBy: null,
}
const transfer: PaymentMethodSettings = { ...online, method: 'TRANSFER', enabled: false }
const cash: PaymentMethodSettings = {
  ...online,
  method: 'CASH',
  enabled: true,
  instructions: 'En la oficina',
  updatedAt: '2026-12-10T15:00:00Z',
  updatedBy: 'Carlos',
}

const ACCOUNT = `${API}/admin/company/payment-account`
const noAccount: PaymentAccount = {
  needed: true,
  allowed: true,
  status: 'DISCONNECTED',
  accountId: null,
  holder: null,
  live: true,
  connectedAt: null,
  connectedBy: null,
  paidBookings: 0,
}
const connected: PaymentAccount = {
  ...noAccount,
  status: 'CONNECTED',
  accountId: '123456789',
  holder: 'VIAJESROJAS',
  connectedAt: '2026-12-10T15:00:00Z',
  connectedBy: 'Carlos',
}

/** Answers the settings and records what is sent to change them. */
function company(methods: PaymentMethodSettings[], answer?: () => Response) {
  const sent: unknown[] = []
  server.use(
    loggedInAs(admin),
    csrfHandler,
    http.get(ACCOUNT, () => HttpResponse.json({ ...noAccount, needed: false })),
    http.get(`${API}/admin/company/payment-methods`, () => HttpResponse.json(methods)),
    http.put(`${API}/admin/company/payment-methods/:method`, async ({ request, params }) => {
      const body = (await request.json()) as Partial<PaymentMethodSettings>
      sent.push({ method: params.method, ...body })
      const saved = methods.find(({ method }) => method === params.method)
      return answer?.() ?? HttpResponse.json({ ...saved, ...body })
    }),
  )
  return sent
}

const card = (name: string) => screen.findByRole('region', { name })

describe('payments tab', () => {
  it('turns on the transfers with the account and the password', async () => {
    const sent = company([online, transfer, cash])
    const user = userEvent.setup()
    renderApp(PATH)

    const form = within(await card('Transferencia'))
    await user.click(form.getByLabelText('Ofrecer en la web'))
    await user.click(form.getByRole('button', { name: 'Guardar' }))
    expect(await form.findByText('Indicá el titular de la cuenta')).toBeInTheDocument()
    expect(form.getByText('Indicá el alias, o el CBU o CVU')).toBeInTheDocument()

    await user.type(form.getByLabelText('Titular de la cuenta'), 'Carlos Sosa')
    await user.type(form.getByLabelText('Alias'), 'viajes.rojas')
    await user.click(form.getByRole('button', { name: 'Guardar' }))
    expect(
      await form.findByText('Ingresá tu contraseña para guardar estos datos'),
    ).toBeInTheDocument()
    expect(sent).toEqual([])

    await user.type(form.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(form.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Transferencia: cambios guardados')).toBeInTheDocument()
    expect(sent).toEqual([
      {
        method: 'TRANSFER',
        enabled: true,
        holder: 'Carlos Sosa',
        alias: 'viajes.rojas',
        account: '',
        instructions: '',
        currentPassword: 'una-clave-larga',
      },
    ])
  })

  it('turns a method off without the password, and says who changed it last', async () => {
    const sent = company([online, transfer, cash])
    const user = userEvent.setup()
    renderApp(PATH)

    const form = within(await card('Efectivo'))
    expect(form.getByText(/Último cambio: .*, por Carlos\./)).toBeInTheDocument()
    expect(form.queryByLabelText('Tu contraseña')).not.toBeInTheDocument()
    await user.click(form.getByLabelText('Ofrecer en la web'))
    await user.click(form.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Efectivo: cambios guardados')).toBeInTheDocument()
    expect(sent).toEqual([{ method: 'CASH', enabled: false, instructions: 'En la oficina' }])
  })

  it('shows what the backend rejects', async () => {
    company([online, transfer, cash], () =>
      problem(422, 'Tiene que quedar al menos un medio de pago activo.'),
    )
    const user = userEvent.setup()
    renderApp(PATH)

    const form = within(await card('Mercado Pago'))
    await user.click(await form.findByLabelText('Ofrecer en la web'))
    await user.click(form.getByRole('button', { name: 'Guardar' }))
    expect(await form.findByRole('alert')).toHaveTextContent(
      'Tiene que quedar al menos un medio de pago activo.',
    )
  })

  it('does not let a company collect online until it is allowed to', async () => {
    company([{ ...online, enabled: false, available: false }, transfer, cash])
    server.use(http.get(ACCOUNT, () => HttpResponse.json({ ...noAccount, allowed: false })))
    renderApp(PATH)

    const mercadoPago = within(await card('Mercado Pago'))
    expect(
      await mercadoPago.findByText('El pago online todavía no está habilitado para tu empresa.'),
    ).toBeInTheDocument()
    expect(mercadoPago.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    expect(mercadoPago.queryByRole('button', { name: /Conectar/ })).not.toBeInTheDocument()
  })
})

describe('account of Mercado Pago', () => {
  beforeEach(() => {
    vi.mocked(leaveSite).mockClear()
  })

  /** The account and the settings as the backend has them, which change with each answer. */
  function account(initial: PaymentAccount) {
    let current = initial
    const sent: { path: string; body: unknown }[] = []
    let answer: ((path: string) => Response | PaymentAccount) | null = null
    const act = async ({ request }: { request: Request }) => {
      const path = new URL(request.url).pathname.split('/payment-account')[1] ?? ''
      sent.push({ path, body: await request.json() })
      const result = answer?.(path)
      if (result instanceof Response) return result
      current = result ?? current
      return HttpResponse.json(current)
    }
    company([online, transfer, cash])
    server.use(
      http.get(ACCOUNT, () => HttpResponse.json(current)),
      http.get(`${API}/admin/company/payment-methods`, () => {
        const available = current.status === 'CONNECTED'
        return HttpResponse.json([{ ...online, available, enabled: available }, transfer, cash])
      }),
      http.put(ACCOUNT, act),
      http.post(`${ACCOUNT}/:action`, act),
    )
    return {
      sent,
      answerWith: (next: typeof answer) => {
        answer = next
      },
    }
  }

  it('goes to Mercado Pago to accept, after the password', async () => {
    const url = 'https://auth.mercadopago.com/authorization?client_id=1&state=.x'
    const { sent, answerWith } = account(noAccount)
    answerWith(() => problem(422, 'La contraseña no es correcta.'))
    const user = userEvent.setup()
    renderApp(PATH)

    const mercadoPago = within(await card('Mercado Pago'))
    await user.click(await mercadoPago.findByRole('button', { name: 'Conectar Mercado Pago' }))
    expect(mercadoPago.queryByLabelText('Ofrecer en la web')).not.toBeInTheDocument()
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(dialog.getByRole('button', { name: 'Ir a Mercado Pago' }))
    expect(await dialog.findByText('La contraseña no es correcta.')).toBeInTheDocument()
    expect(leaveSite).not.toHaveBeenCalled()

    answerWith(() => HttpResponse.json({ url }, { status: 201 }))
    await user.click(dialog.getByRole('button', { name: 'Ir a Mercado Pago' }))
    await waitFor(() => expect(leaveSite).toHaveBeenCalledExactlyOnceWith(url))
    expect(sent.at(-1)).toEqual({
      path: '/authorizations',
      body: { currentPassword: 'una-clave-larga' },
    })
  })

  it('never leaves the site for a page it does not know', async () => {
    const { answerWith } = account(noAccount)
    answerWith(() => HttpResponse.json({ url: 'https://evil.example/' }, { status: 201 }))
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(await screen.findByRole('button', { name: 'Conectar Mercado Pago' }))
    await user.type(screen.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(screen.getByRole('button', { name: 'Ir a Mercado Pago' }))

    expect(await screen.findByText(/No pudimos abrir la página/)).toBeInTheDocument()
    expect(leaveSite).not.toHaveBeenCalled()
  })

  it('finishes when the admin comes back, once and without leaving the code in the address', async () => {
    const { sent, answerWith } = account(noAccount)
    answerWith(() => ({ ...connected, live: false }))
    const { router } = renderApp(`${PATH}#autorizacion=TG-1%26x&estado=.abc`)

    const mercadoPago = within(await card('Mercado Pago'))
    expect(await mercadoPago.findByText('VIAJESROJAS')).toBeInTheDocument()
    expect(mercadoPago.getByText('Número de cuenta: 123456789')).toBeInTheDocument()
    expect(mercadoPago.getByText('Cuenta de prueba')).toBeInTheDocument()
    expect(mercadoPago.getByText(/Conectada el .* por Carlos\./)).toBeInTheDocument()
    expect(await mercadoPago.findByLabelText('Ofrecer en la web')).toBeChecked()
    expect(screen.getByText('Mercado Pago conectado')).toBeInTheDocument()
    expect(sent).toEqual([{ path: '', body: { code: 'TG-1&x', state: '.abc' } }])
    expect(router.state.location.hash).toBe('')
  })

  it('tells why it was not connected', async () => {
    const { answerWith } = account(noAccount)
    answerWith(() => problem(409, 'Esa cuenta de Mercado Pago ya está conectada a otra empresa.'))
    renderApp(`${PATH}#autorizacion=TG-1&estado=.abc`)

    const mercadoPago = within(await card('Mercado Pago'))
    expect(await mercadoPago.findByRole('alert')).toHaveTextContent('ya está conectada a otra')
    expect(mercadoPago.getByRole('button', { name: 'Conectar Mercado Pago' })).toBeInTheDocument()
  })

  it('tells that nothing was connected if they did not accept', async () => {
    const { sent } = account(noAccount)
    const { router } = renderApp(`${PATH}#conexion=cancelada`)

    expect(await screen.findByText(/porque no aceptaste en Mercado Pago/)).toBeInTheDocument()
    expect(router.state.location.hash).toBe('')
    expect(sent).toEqual([])
  })

  it('asks to connect again an account that stopped working', async () => {
    account({ ...connected, status: 'RECONNECT' })
    renderApp(PATH)

    const mercadoPago = within(await card('Mercado Pago'))
    expect(await mercadoPago.findByText('La cuenta dejó de funcionar')).toBeInTheDocument()
    expect(mercadoPago.getByRole('button', { name: 'Volver a conectar' })).toBeInTheDocument()
    expect(mercadoPago.getByText('Inactivo')).toBeInTheDocument()
    expect(mercadoPago.queryByLabelText('Ofrecer en la web')).not.toBeInTheDocument()
  })

  it('warns before disconnecting an account with paid bookings', async () => {
    const { sent, answerWith } = account({ ...connected, paidBookings: 3 })
    answerWith(() => noAccount)
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(await screen.findByRole('button', { name: 'Desconectar' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText(/Hay 3 reservas por viajar pagadas/)).toBeInTheDocument()
    await user.type(dialog.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(dialog.getByRole('button', { name: 'Desconectar' }))

    expect(await screen.findByText('Mercado Pago desconectado')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Conectar Mercado Pago' })).toBeInTheDocument()
    expect(sent).toEqual([
      { path: '/disconnections', body: { currentPassword: 'una-clave-larga' } },
    ])
  })

  it.each([
    'https://evil.example/',
    'http://auth.mercadopago.com/authorization',
    'https://auth.mercadopago.com.evil.example/authorization',
    'https://auth.mercadopago.com@evil.example/',
    'javascript:alert(1)',
    '/admin',
    '',
  ])('does not take %s as a page of Mercado Pago', (url) => {
    expect(isConnectionPage(url)).toBe(false)
  })
})
