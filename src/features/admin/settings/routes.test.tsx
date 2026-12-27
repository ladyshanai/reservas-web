import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  API,
  admin,
  adminOfferings,
  csrfHandler,
  loggedInAs,
  problem,
} from '../../../test/handlers'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import type { Route } from './types'

const PATH = '/admin/configuracion/recorridos'

const toCapital: Route = {
  id: 1,
  name: 'Rojas a Capital',
  origin: 'Rojas',
  destination: 'Capital',
  onRequest: false,
  active: true,
}
/** From before routes had their ends. */
const old: Route = { ...toCapital, id: 2, name: 'Especial', origin: null, destination: null }

function company(routes: () => Route[]) {
  return [
    loggedInAs(admin),
    csrfHandler,
    http.get(`${API}/admin/routes`, () => HttpResponse.json(routes())),
  ]
}

describe('routes tab', () => {
  it('adds a route', async () => {
    let routes: Route[] = []
    let sentBody: unknown
    server.use(
      http.post(`${API}/admin/routes`, async ({ request }) => {
        sentBody = await request.json()
        routes = [toCapital]
        return HttpResponse.json(toCapital, { status: 201 })
      }),
      ...company(() => routes),
    )
    const user = userEvent.setup()
    renderApp(PATH)

    expect(await screen.findByText('Todavía no hay recorridos cargados.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Origen'), 'Rojas')
    await user.type(screen.getByLabelText('Destino'), 'Capital')
    await user.click(screen.getByRole('button', { name: 'Agregar recorrido' }))
    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(sentBody).toBeUndefined()

    await user.type(screen.getByLabelText('Nombre'), 'Rojas a Capital')
    await user.click(await screen.findByLabelText('Se ofrece en «Viaje exclusivo»'))
    await user.click(screen.getByRole('button', { name: 'Agregar recorrido' }))

    const item = await screen.findByRole('listitem', { name: 'Rojas a Capital' })
    expect(within(item).getByText('Rojas → Capital')).toBeInTheDocument()
    expect(sentBody).toEqual({
      name: 'Rojas a Capital',
      origin: 'Rojas',
      destination: 'Capital',
      onRequest: true,
    })
  })

  it('stops a route, or says which schedules still use it', async () => {
    let route = toCapital
    let isInUse = true
    server.use(
      http.put(`${API}/admin/routes/1`, async ({ request }) => {
        if (isInUse) return problem(409, 'Hay horarios activos de «Puerta a puerta».')
        route = { ...route, ...((await request.json()) as Partial<Route>) }
        return HttpResponse.json(route)
      }),
      ...company(() => [route]),
    )
    const user = userEvent.setup()
    renderApp(PATH)

    const item = await screen.findByRole('listitem', { name: 'Rojas a Capital' })
    await user.click(within(item).getByRole('button', { name: 'Desactivar' }))
    await user.click(within(item).getByRole('button', { name: 'Sí, desactivar' }))
    expect(await within(item).findByRole('alert')).toHaveTextContent(/Hay horarios activos/)

    isInUse = false
    await user.click(within(item).getByRole('button', { name: 'Desactivar' }))
    await user.click(within(item).getByRole('button', { name: 'Sí, desactivar' }))
    expect(await within(item).findByText('Inactivo')).toBeInTheDocument()
    expect(within(item).getByRole('button', { name: 'Activar' })).toBeInTheDocument()
  })

  it('completes an old route, without naming a service the company does not offer', async () => {
    let route = old
    let sentBody: unknown
    server.use(
      http.get(`${API}/admin/offerings`, () =>
        HttpResponse.json(adminOfferings({ EXCLUSIVE: { status: 'DISABLED' } })),
      ),
      http.put(`${API}/admin/routes/2`, async ({ request }) => {
        sentBody = await request.json()
        route = { ...route, origin: 'Rojas', destination: 'Junín' }
        return HttpResponse.json(route)
      }),
      ...company(() => [route]),
    )
    const user = userEvent.setup()
    renderApp(PATH)

    const item = await screen.findByRole('listitem', { name: 'Especial' })
    expect(within(item).getByText('Falta completar el origen y el destino.')).toBeInTheDocument()
    expect(within(item).queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Editar' }))
    await user.type(within(item).getByLabelText('Origen'), 'Rojas')
    await user.type(within(item).getByLabelText('Destino'), 'Junín')
    expect(screen.queryByText(/exclusivo/i)).not.toBeInTheDocument()
    await user.click(within(item).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(within(item).getByText('Rojas → Junín')).toBeInTheDocument())
    expect(sentBody).toEqual({
      name: 'Especial',
      origin: 'Rojas',
      destination: 'Junín',
      onRequest: false,
      active: true,
    })
  })
})
