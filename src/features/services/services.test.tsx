import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { company } from '../../test/handlers'
import { PUBLIC } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'
import { SERVICE_LIST } from './services'

describe('booking pages', () => {
  it.each(SERVICE_LIST)(
    'says $code is not available when the company does not offer it',
    async ({ code, bookingPath }) => {
      server.use(
        http.get(PUBLIC, () =>
          HttpResponse.json({
            ...company,
            offerings: company.offerings.filter((offering) => offering.code !== code),
          }),
        ),
      )
      renderApp(bookingPath)

      expect(await screen.findByText('Este servicio no está disponible')).toBeVisible()
      expect(screen.getByRole('link', { name: 'Ver servicios' })).toHaveAttribute('href', '/')
      expect(screen.queryByRole('button', { name: /disponible/ })).not.toBeInTheDocument()
    },
  )
  it('does not invite to book when the company offers nothing', async () => {
    server.use(http.get(PUBLIC, () => HttpResponse.json({ ...company, offerings: [] })))
    renderApp('/')

    expect(await screen.findByText(/no estamos tomando reservas nuevas/)).toBeVisible()
    expect(screen.queryByText('¿Cómo funciona?')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Consultá tu reserva' })).toBeVisible()
  })
})
