import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  anonymous,
  csrfHandler,
  noDoorToDoorBookings,
  loggedInAs,
  problem,
} from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

describe('authentication', () => {
  it('sends anonymous users from the admin panel to the login page', async () => {
    server.use(anonymous)

    const { router } = renderApp('/admin/paquetes')

    expect(await screen.findByRole('heading', { name: 'Ingresar' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/ingresar')
  })

  it('logs in with the company slug and CSRF token, then goes back to the requested page', async () => {
    let loginBody: unknown
    let csrfHeader: string | null = null
    server.use(
      anonymous,
      csrfHandler,
      noDoorToDoorBookings,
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
    renderApp('/admin/ingresar')

    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Teléfono o contraseña incorrectos.')
  })

  it('validates the form before calling the backend', async () => {
    server.use(anonymous)
    const user = userEvent.setup()
    renderApp('/admin/ingresar')

    await user.click(await screen.findByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('El teléfono es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
  })

  it('ignores external redirect targets after login', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/sessions`, () => HttpResponse.json(admin, { status: 201 })),
      noDoorToDoorBookings,
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/ingresar')
    await router.navigate('/admin/ingresar', { state: { from: '//evil.example.com' } })

    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    // Lands on the panel, never on the external site.
    expect(
      await screen.findByRole('navigation', { name: 'Panel de administración' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
  })

  it('sends an admin who opens the login page straight to the panel', async () => {
    server.use(loggedInAs(admin), noDoorToDoorBookings)

    const { router } = renderApp('/admin/ingresar')

    expect(
      await screen.findByRole('navigation', { name: 'Panel de administración' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin')
  })

  it('shows the public home page without asking for a session', async () => {
    let askedForSession = false
    server.use(
      http.get(`${API}/users/me`, () => {
        askedForSession = true
        return HttpResponse.json(admin)
      }),
    )

    renderApp('/')

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido a CS viajes y comisiones' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Mi reserva' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Usuario/ })).not.toBeInTheDocument()
    expect(askedForSession).toBe(false)
  })

  it('closes the user menu with Escape or a click outside', async () => {
    server.use(loggedInAs(admin), noDoorToDoorBookings)
    const user = userEvent.setup()
    renderApp('/admin')

    const userButton = await screen.findByRole('button', { name: 'Usuario: Carlos' })
    await user.click(userButton)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()

    await user.click(userButton)
    await user.click(screen.getByRole('heading', { name: 'Puerta a puerta', level: 1 }))
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()
  })

  it('logs out and returns to the login page', async () => {
    let loggedOut = false
    server.use(
      http.get(`${API}/users/me`, () =>
        loggedOut ? problem(401, 'Iniciá sesión para continuar.') : HttpResponse.json(admin),
      ),
      noDoorToDoorBookings,
      csrfHandler,
      http.delete(`${API}/sessions/current`, () => {
        loggedOut = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    const userButton = await screen.findByRole('button', { name: 'Usuario: Carlos' })
    expect(screen.queryByRole('link', { name: 'Mi reserva' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()

    await user.click(userButton)
    expect(userButton).toHaveAttribute('aria-expanded', 'true')
    await user.click(screen.getByRole('button', { name: 'Salir' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/ingresar'))
    expect(loggedOut).toBe(true)
    expect(screen.queryByRole('button', { name: /Usuario/ })).not.toBeInTheDocument()
  })
})
