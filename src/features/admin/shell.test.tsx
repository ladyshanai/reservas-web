import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { admin, loggedInAs, emptyDashboard } from '../../test/handlers'
import { parcelSearch } from '../../test/parcelSearch'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

describe('admin shell', () => {
  it('shows where the admin is in the breadcrumbs', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    renderApp('/admin')

    const crumbs = await screen.findByRole('navigation', { name: 'Ruta de navegación' })
    expect(within(crumbs).getByText('Operaciones')).toBeInTheDocument()
    expect(within(crumbs).getByText('Inicio')).toHaveAttribute('aria-current', 'page')
  })

  it('opens the menu as a drawer and closes it with Escape, giving the focus back', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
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
      emptyDashboard,
      parcelSearch(() => []),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: 'Abrir menú' }))
    const nav = screen.getByRole('navigation', { name: 'Panel de administración' })
    await user.click(within(nav).getByRole('link', { name: 'Paquetes' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/paquetes'))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
        'aria-expanded',
        'false',
      ),
    )
    // The focus goes on to the page that was chosen.
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('collapses the desktop menu, keeps the names of its links and remembers it', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    const user = userEvent.setup()
    renderApp('/admin')

    await user.click(await screen.findByRole('button', { name: 'Contraer menú' }))
    const nav = screen.getByRole('navigation', { name: 'Panel de administración' })
    expect(within(nav).getByRole('link', { name: 'Paquetes' })).toBeInTheDocument()

    cleanup()
    renderApp('/admin')
    await user.click(await screen.findByRole('button', { name: 'Expandir menú' }))
    expect(screen.getByRole('button', { name: 'Contraer menú' })).toBeInTheDocument()
  })

  it('lets keyboard users skip to the content', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    renderApp('/admin')

    expect(await screen.findByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute(
      'href',
      '#contenido',
    )
    expect(document.getElementById('contenido')?.tagName).toBe('MAIN')
  })
})
