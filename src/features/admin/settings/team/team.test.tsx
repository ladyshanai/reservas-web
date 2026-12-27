import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  admin,
  API,
  csrfHandler,
  emptyDashboard,
  loggedInAs,
  operator,
  problem,
  quietDashboard,
  setupSteps,
} from '../../../../test/handlers'
import { renderApp } from '../../../../test/renderApp'
import { server } from '../../../../test/server'
import type { TeamMember } from './types'

const PATH = '/admin/configuracion/equipo'
const URL_WITH_KEY = 'http://test-company.localhost:5173/admin/acceso#clave=una-clave'
const LINK = { url: URL_WITH_KEY, expiresAt: '2026-12-28T15:00:00Z' }

const carlos: TeamMember = {
  id: admin.id,
  name: 'Carlos',
  phone: '2475000000',
  role: 'ADMIN',
  active: true,
  pending: false,
}
const marta: TeamMember = {
  ...carlos,
  id: 3,
  name: 'Marta',
  phone: '2475000001',
  role: 'OPERATOR',
  pending: true,
}

/** Answers the team and records what is sent to change it. */
function team(members: TeamMember[], refusal?: () => Response) {
  const sent: unknown[] = []
  const record = (answer: (body: Record<string, unknown>) => object) =>
    async function resolve({ request }: { request: Request }) {
      const body = (await request.json()) as Record<string, unknown>
      sent.push(body)
      return refusal?.() ?? HttpResponse.json(answer(body))
    }
  server.use(
    loggedInAs(admin),
    csrfHandler,
    http.get(`${API}/admin/team`, () => HttpResponse.json(members)),
    http.post(
      `${API}/admin/team`,
      record((body) => ({ member: { ...marta, name: body.name }, link: LINK })),
    ),
    http.patch(
      `${API}/admin/team/3`,
      record((body) => ({ ...marta, ...body })),
    ),
    http.post(
      `${API}/admin/team/3/links`,
      record(() => LINK),
    ),
  )
  return sent
}

const member = (name: string) => screen.findByRole('listitem', { name })

describe('team tab', () => {
  it('shows who is in the team, and nothing to do on your own account', async () => {
    team([carlos, marta])
    renderApp(PATH)

    const own = within(await member('Carlos'))
    expect(own.getByText('Vos')).toBeInTheDocument()
    expect(own.queryByRole('button')).not.toBeInTheDocument()
    const other = within(await member('Marta'))
    expect(other.getByText('Operador')).toBeInTheDocument()
    expect(other.getByText('Todavía no eligió su contraseña.')).toBeInTheDocument()
  })

  it('adds someone and shows the link to hand over', async () => {
    const sent = team([carlos])
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(await screen.findByRole('button', { name: 'Sumar al equipo' }))
    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('Ingresá tu contraseña')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nombre'), 'Luis')
    await user.type(screen.getByLabelText('Teléfono'), '2475 408616')
    await user.type(screen.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(screen.getByRole('button', { name: 'Sumar al equipo' }))

    expect(await screen.findByText('Enlace para Luis')).toBeInTheDocument()
    expect(screen.getByText(URL_WITH_KEY)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar enlace' })).toBeInTheDocument()
    expect(screen.getByLabelText('Tu contraseña')).toHaveValue('')
    expect(sent).toEqual([
      { name: 'Luis', phone: '2475 408616', role: 'OPERATOR', currentPassword: 'una-clave-larga' },
    ])
  })

  it('changes a role only with the password', async () => {
    const sent = team([carlos, marta])
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(
      within(await member('Marta')).getByRole('button', { name: 'Pasar a administrador' }),
    )
    const dialog = within(screen.getByRole('dialog', { name: 'Marta: pasar a administrador' }))
    await user.type(dialog.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(dialog.getByRole('button', { name: 'Cambiar rol' }))

    expect(await screen.findByText('Rol cambiado')).toBeInTheDocument()
    expect(sent).toEqual([{ role: 'ADMIN', currentPassword: 'una-clave-larga' }])
  })

  it('says under the field that the password is wrong', async () => {
    team([carlos, marta], () =>
      problem(422, 'Revisá los datos.', {
        errors: { currentPassword: 'La contraseña actual no es correcta.' },
      }),
    )
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(within(await member('Marta')).getByRole('button', { name: 'Nuevo enlace' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText('Tu contraseña'), 'otra')
    await user.click(dialog.getByRole('button', { name: 'Generar enlace' }))

    expect(await dialog.findByText('La contraseña actual no es correcta.')).toBeInTheDocument()
  })

  it('gives another link to whoever forgot the password', async () => {
    team([carlos, marta])
    const user = userEvent.setup()
    renderApp(PATH)

    await user.click(within(await member('Marta')).getByRole('button', { name: 'Nuevo enlace' }))
    const dialog = within(screen.getByRole('dialog'))
    await user.type(dialog.getByLabelText('Tu contraseña'), 'una-clave-larga')
    await user.click(dialog.getByRole('button', { name: 'Generar enlace' }))

    expect(await dialog.findByText(URL_WITH_KEY)).toBeInTheDocument()
  })

  it('deactivates asking first, without a password', async () => {
    const sent = team([carlos, marta])
    const user = userEvent.setup()
    renderApp(PATH)

    const item = within(await member('Marta'))
    await user.click(item.getByRole('button', { name: 'Desactivar' }))
    await user.click(item.getByRole('button', { name: 'Sí, desactivar' }))

    expect(await screen.findByText('Cuenta desactivada')).toBeInTheDocument()
    expect(sent).toEqual([{ active: false }])
  })
})

describe('what an operator sees', () => {
  it('has no settings in the menu nor by their address', async () => {
    server.use(loggedInAs(operator))
    renderApp(PATH)

    expect(await screen.findByText('No tenés permiso para ver esta sección.')).toBeInTheDocument()
    const menu = within(screen.getByRole('navigation', { name: 'Panel de administración' }))
    expect(await menu.findByRole('link', { name: 'Paquetes' })).toBeInTheDocument()
    expect(menu.queryByRole('link', { name: 'Configuración' })).not.toBeInTheDocument()
  })

  it('has no first steps in Inicio, which are not even asked for', async () => {
    server.use(
      loggedInAs(operator),
      emptyDashboard,
      http.get(`${API}/admin/company/setup`, () => {
        throw new Error('An operator must not ask for this')
      }),
    )
    renderApp('/admin')

    expect(await screen.findByText('Está todo al día.')).toBeInTheDocument()
    expect(screen.queryByText('Primeros pasos')).not.toBeInTheDocument()
  })
})

describe('first steps', () => {
  it('lists what is missing with a link to each', async () => {
    server.use(
      loggedInAs(admin),
      http.get(`${API}/admin/dashboard`, () => HttpResponse.json(quietDashboard)),
      setupSteps({ rates: false, payments: false }),
    )
    renderApp('/admin')

    const card = within(await screen.findByRole('region', { name: 'Primeros pasos' }))
    expect(card.getByText(/5 de 7 listos/)).toBeInTheDocument()
    expect(card.getByRole('link', { name: 'Cargá los precios' })).toHaveAttribute(
      'href',
      '/admin/configuracion/tarifas',
    )
    expect(card.getByRole('link', { name: 'Cargá los recorridos (listo)' })).toBeInTheDocument()
  })

  it('goes away with the last one', async () => {
    server.use(loggedInAs(admin), emptyDashboard)
    renderApp('/admin')

    expect(await screen.findByText('Está todo al día.')).toBeInTheDocument()
    expect(screen.queryByText('Primeros pasos')).not.toBeInTheDocument()
  })
})
