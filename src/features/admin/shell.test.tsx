import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, admin, loggedInAs, noDoorToDoorBookings } from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

describe('admin shell', () => {
  it('shows where the admin is in the breadcrumbs', async () => {
    server.use(loggedInAs(admin), noDoorToDoorBookings)
    renderApp('/admin')

    const crumbs = await screen.findByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs).getByText('Operaciones')).toBeInTheDocument()
    expect(within(crumbs).getByText('Puerta a puerta')).toHaveAttribute('aria-current', 'page')
  })

  it('opens the menu as a drawer and closes it with Escape, giving the focus back', async () => {
    server.use(loggedInAs(admin), noDoorToDoorBookings)
    const user = userEvent.setup()
    renderApp('/admin')

    const openButton = await screen.findByRole('button', { name: 'Abrir menú' })
    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    await user.click(openButton)

    expect(openButton).toHaveAttribute('aria-expanded', 'true')
    // The page behind the drawer cannot be reached meanwhile.
    expect(openButton.closest('[inert]')).not.toBeNull()
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'CS viajes y comisiones' })).toHaveFocus(),
    )

    await user.keyboard('{Escape}')
    expect(openButton).toHaveAttribute('aria-expanded', 'false')
    expect(openButton.closest('[inert]')).toBeNull()
    expect(openButton).toHaveFocus()
  })

  it('closes the drawer when a section is chosen', async () => {
    server.use(
      loggedInAs(admin),
      noDoorToDoorBookings,
      http.get(`${API}/admin/parcels`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: 'Abrir menú' }))
    const nav = screen.getByRole('navigation', { name: 'Panel de administración' })
    await user.click(within(nav).getByRole('link', { name: 'Paquetes' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/paquetes'))
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('lets keyboard users skip to the content', async () => {
    server.use(loggedInAs(admin), noDoorToDoorBookings)
    renderApp('/admin')

    expect(await screen.findByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute(
      'href',
      '#contenido',
    )
    expect(document.getElementById('contenido')?.tagName).toBe('MAIN')
  })
})
