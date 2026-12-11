import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  anonymous,
  csrfHandler,
  customer,
  emptyAgenda,
  loggedInAs,
  problem,
} from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

describe('authentication', () => {
  it('sends anonymous users from a private page to the login page', async () => {
    server.use(anonymous)

    const { router } = renderApp('/mis-reservas')

    expect(await screen.findByRole('heading', { name: 'Ingresar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ingresar')
  })

  it('logs in with the company slug and CSRF token, then goes back to the requested page', async () => {
    let loginBody: unknown
    let csrfHeader: string | null = null
    server.use(
      anonymous,
      csrfHandler,
      emptyAgenda,
      http.post(`${API}/sessions`, async ({ request }) => {
        loginBody = await request.json()
        csrfHeader = request.headers.get('X-XSRF-TOKEN')
        return HttpResponse.json(admin, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(
      await screen.findByRole('navigation', { name: 'Panel de administración' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
    expect(loginBody).toEqual({
      companySlug: 'test-company',
      phone: '2474 123456',
      password: 'secret-pass',
    })
    expect(csrfHeader).toBe('test-csrf')
  })

  it('shows the backend message when the credentials are wrong', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/sessions`, () => problem(401, 'Teléfono o contraseña incorrectos.')),
    )
    const user = userEvent.setup()
    renderApp('/ingresar')

    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Teléfono o contraseña incorrectos.')
  })

  it('validates the form before calling the backend', async () => {
    server.use(anonymous)
    const user = userEvent.setup()
    renderApp('/ingresar')

    await user.click(await screen.findByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('El teléfono es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
  })

  it('ignores external redirect targets after login', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/sessions`, () => HttpResponse.json(customer, { status: 201 })),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/ingresar')
    await router.navigate('/ingresar', { state: { from: '//evil.example.com' } })

    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('heading', { name: 'Hola, Ana Pérez' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('registers, logs in and lands on the home page', async () => {
    let registerBody: unknown
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/users`, async ({ request }) => {
        registerBody = await request.json()
        return HttpResponse.json(customer, { status: 201 })
      }),
      http.post(`${API}/sessions`, () => HttpResponse.json(customer, { status: 201 })),
    )
    const user = userEvent.setup()
    renderApp('/registro')

    await user.type(await screen.findByLabelText('Nombre y apellido'), 'Ana Pérez')
    await user.type(screen.getByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.type(screen.getByLabelText('Repetir contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByRole('heading', { name: 'Hola, Ana Pérez' })).toBeInTheDocument()
    expect(registerBody).toEqual({
      companySlug: 'test-company',
      name: 'Ana Pérez',
      phone: '2474 123456',
      password: 'secret-pass',
    })
  })

  it('shows backend field errors under each field on sign-up', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/users`, () =>
        problem(409, 'Hay datos inválidos en el pedido.', {
          errors: { phone: 'Ya existe una cuenta con ese teléfono.' },
        }),
      ),
    )
    const user = userEvent.setup()
    renderApp('/registro')

    await user.type(await screen.findByLabelText('Nombre y apellido'), 'Ana Pérez')
    await user.type(screen.getByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.type(screen.getByLabelText('Repetir contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByLabelText('Teléfono')).toHaveAccessibleDescription(
      'Ya existe una cuenta con ese teléfono.',
    )
  })

  it('blocks the admin section for customers', async () => {
    server.use(loggedInAs(customer))

    renderApp('/admin')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No tenés permiso para ver esta sección.',
    )
  })

  it('sends admins from the home page to the admin panel', async () => {
    server.use(loggedInAs(admin), emptyAgenda)

    const { router } = renderApp('/')

    expect(
      await screen.findByRole('navigation', { name: 'Panel de administración' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
  })

  it('logs out and returns to the login page', async () => {
    let loggedOut = false
    server.use(
      http.get(`${API}/users/me`, () =>
        loggedOut ? problem(401, 'Iniciá sesión para continuar.') : HttpResponse.json(customer),
      ),
      csrfHandler,
      http.delete(`${API}/sessions/current`, () => {
        loggedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Salir' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/ingresar'))
    expect(loggedOut).toBe(true)
  })
})
