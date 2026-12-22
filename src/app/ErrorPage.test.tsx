import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorPage } from './ErrorPage'
import { routes } from './routes'

function BrokenPage(): never {
  throw new Error('secret detail')
}

describe('ErrorPage', () => {
  // React and the router log the error on purpose: it is expected here.
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => vi.restoreAllMocks())

  it('replaces a broken page, without technical details, and leads back home', async () => {
    const router = createMemoryRouter(
      [
        { path: '/', element: <p>Inicio</p> },
        { path: '/rota', element: <BrokenPage />, errorElement: <ErrorPage homePath="/" /> },
      ],
      { initialEntries: ['/rota'] },
    )
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal')
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }))
    expect(await screen.findByText('Inicio')).toBeInTheDocument()
  })

  it('covers every area of the app', () => {
    const [root] = routes
    expect(root.errorElement).toBeDefined()
    const areas = root.children?.flatMap((area) => area.children ?? []) ?? []
    expect(areas.filter((route) => route.errorElement)).toHaveLength(2)
  })
})
