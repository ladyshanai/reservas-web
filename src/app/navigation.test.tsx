import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { admin, anonymous, emptyDashboard, loggedInAs } from '../test/handlers'
import { renderApp } from '../test/renderApp'
import { server } from '../test/server'

describe('moving between pages', () => {
  it('names each page in the tab and moves the focus to its content', async () => {
    server.use(anonymous)
    const user = userEvent.setup()
    const { router } = renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    await waitFor(() => expect(document.title).toBe('CS viajes y comisiones'))
    // The first page is a normal load: the browser decides the focus.
    expect(screen.getByRole('main')).not.toHaveFocus()

    await user.click(screen.getByRole('link', { name: 'Mis reservas' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/mi-reserva'))
    await waitFor(() => expect(document.title).toBe('Mis reservas · CS viajes y comisiones'))
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('names the pages of the panel, which are loaded apart', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    renderApp('/admin')

    expect(await screen.findByRole('button', { name: 'Abrir menú' })).toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Panel · CS viajes y comisiones'))
  })
})
