import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { anonymous, API, csrfHandler, problem } from '../../test/handlers'
import { PUBLIC } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

const NOT_USABLE = 'Este enlace venció o ya se usó. Pedile otro a quien administra tu empresa.'

const owner = http.post(`${PUBLIC}/account-links/lookups`, () =>
  HttpResponse.json({ name: 'Marta', phone: '2475000001' }),
)

describe('link to choose a password', () => {
  it('takes the key out of the address, saves the password and goes to the login', async () => {
    const sent: unknown[] = []
    server.use(
      anonymous,
      csrfHandler,
      owner,
      http.put(`${PUBLIC}/account-links/password`, async ({ request }) => {
        sent.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin/acceso#clave=la-clave')

    expect(await screen.findByText(/Hola, Marta/)).toBeInTheDocument()
    expect(screen.getByText('2475000001')).toBeInTheDocument()
    expect(router.state.location.hash).toBe('')

    await user.type(screen.getByLabelText('Contraseña nueva'), 'corta')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    expect(await screen.findByText('Usá al menos 10 caracteres')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Contraseña nueva'), '-pero-ahora-larga')
    await user.type(screen.getByLabelText('Repetir contraseña nueva'), 'corta-pero-ahora-larga')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/ingresar'))
    expect(await screen.findByText('Contraseña guardada')).toBeInTheDocument()
    expect(sent).toEqual([{ key: 'la-clave', newPassword: 'corta-pero-ahora-larga' }])
  })

  it('says that a used or expired link is no longer good', async () => {
    server.use(
      csrfHandler,
      http.post(`${PUBLIC}/account-links/lookups`, () => problem(404, NOT_USABLE)),
    )
    renderApp('/admin/acceso#clave=vieja')

    expect(await screen.findByText(NOT_USABLE)).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument()
  })

  it('asks for the whole link when its key is missing', async () => {
    renderApp('/admin/acceso')

    expect(await screen.findByText(/A este enlace le falta una parte/)).toBeInTheDocument()
  })
})

describe('address of a company that is not there', () => {
  it('says so in every page, the panel included', async () => {
    server.use(
      anonymous,
      http.get(PUBLIC, () => problem(404, 'La empresa no existe.')),
      http.get(`${API}/admin/offerings`, () => problem(401, 'Iniciá sesión para continuar.')),
    )
    renderApp('/admin/ingresar')

    expect(await screen.findByText('No encontramos esta empresa')).toBeInTheDocument()
    expect(screen.queryByLabelText('Teléfono')).not.toBeInTheDocument()
  })
})
