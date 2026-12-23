import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  anonymous,
  csrfHandler,
  emptyDashboard,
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
      emptyDashboard,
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

  it('shows and hides the password without sending the form', async () => {
    server.use(anonymous)
    const user = userEvent.setup()
    renderApp('/admin/ingresar')

    const password = await screen.findByLabelText('Contraseña')
    await user.type(password, 'secret-pass')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(password).toHaveValue('secret-pass')

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(password).toHaveAttribute('type', 'password')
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
      emptyDashboard,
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
    server.use(loggedInAs(admin), emptyDashboard)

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
    server.use(loggedInAs(admin), emptyDashboard)
    const user = userEvent.setup()
    renderApp('/admin')

    const userButton = await screen.findByRole('button', { name: 'Usuario: Carlos' })
    await user.click(userButton)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()

    await user.click(userButton)
    await user.click(screen.getByRole('heading', { name: 'Hola, Carlos', level: 1 }))
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()
  })

  it('goes to the login page when the session expired, and back after logging in', async () => {
    let isExpired = true
    server.use(
      loggedInAs(admin),
      csrfHandler,
      http.get(`${API}/admin/blocked-periods`, () =>
        isExpired ? problem(401, 'Iniciá sesión para continuar.') : HttpResponse.json([]),
      ),
      http.get(`${API}/public/companies/test-company/offerings`, () => HttpResponse.json([])),
      http.post(`${API}/sessions`, () => {
        isExpired = false
        return HttpResponse.json(admin, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/configuracion/bloqueos')

    expect(await screen.findByText(/Tu sesión venció/)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/ingresar')

    await user.type(screen.getByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('heading', { name: 'Configuración' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/configuracion/bloqueos')
  })

  describe('password change', () => {
    async function openDialog() {
      const user = userEvent.setup()
      renderApp('/admin')
      await user.click(await screen.findByRole('button', { name: 'Usuario: Carlos' }))
      await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
      const dialog = within(await screen.findByRole('dialog', { name: 'Cambiar contraseña' }))
      const fill = async (current: string, next: string, repeated: string) => {
        await user.type(dialog.getByLabelText('Contraseña actual'), current)
        await user.type(dialog.getByLabelText('Contraseña nueva'), next)
        await user.type(dialog.getByLabelText('Repetir contraseña nueva'), repeated)
        await user.click(dialog.getByRole('button', { name: 'Cambiar contraseña' }))
      }
      return { dialog, fill }
    }

    it('sends the current and the new password, closes and says so', async () => {
      let sent: unknown
      server.use(
        loggedInAs(admin),
        csrfHandler,
        emptyDashboard,
        http.put(`${API}/users/me/password`, async ({ request }) => {
          sent = await request.json()
          return new HttpResponse(null, { status: 204 })
        }),
      )
      const { fill } = await openDialog()
      await fill('la-de-antes', 'una frase larga', 'una frase larga')

      expect(await screen.findByText('Contraseña cambiada')).toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(sent).toEqual({ currentPassword: 'la-de-antes', newPassword: 'una frase larga' })
      expect(screen.getByRole('button', { name: 'Usuario: Carlos' })).toHaveFocus()
    })

    it('checks the new password before sending it', async () => {
      server.use(loggedInAs(admin), emptyDashboard)
      const { dialog, fill } = await openDialog()
      await fill('la-de-antes', 'corta', 'otra')

      expect(await dialog.findByText('Usá al menos 10 caracteres')).toBeInTheDocument()
      expect(dialog.getByText('Las contraseñas no coinciden')).toBeInTheDocument()
    })

    it('shows under its field that the current password is wrong, without leaving the panel', async () => {
      const message = 'La contraseña actual no es correcta.'
      server.use(
        loggedInAs(admin),
        csrfHandler,
        emptyDashboard,
        http.put(`${API}/users/me/password`, () =>
          problem(422, message, { errors: { currentPassword: message } }),
        ),
      )
      const { dialog, fill } = await openDialog()
      await fill('equivocada', 'una frase larga', 'una frase larga')

      expect(await dialog.findByText(message)).toBeInTheDocument()
      expect(dialog.getByLabelText('Contraseña actual')).toBeInvalid()
    })
  })

  it('logs out and returns to the login page', async () => {
    let loggedOut = false
    server.use(
      http.get(`${API}/users/me`, () =>
        loggedOut ? problem(401, 'Iniciá sesión para continuar.') : HttpResponse.json(admin),
      ),
      emptyDashboard,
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
