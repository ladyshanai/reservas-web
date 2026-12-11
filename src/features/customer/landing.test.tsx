import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, anonymous, csrfHandler, customer, problem } from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

async function fillSignUp(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Nombre y apellido'), 'Ana Pérez')
  await user.type(screen.getByLabelText('Teléfono'), '2474 123456')
  await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
  await user.type(screen.getByLabelText('Repetir contraseña'), 'secret-pass')
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

describe('public landing', () => {
  it('shows the company and its services to visitors', async () => {
    server.use(anonymous)
    const icon = document.createElement('link')
    icon.rel = 'icon'
    icon.href = '/favicon.svg'
    document.head.append(icon)

    renderApp('/')

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido a CS viajes y comisiones' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'CS viajes y comisiones' })).toHaveAttribute(
      'href',
      '/',
    )
    await waitFor(() => expect(document.title).toBe('CS viajes y comisiones'))
    expect(document.documentElement.style.getPropertyValue('--color-brand')).toBe('#0548B0')
    // No logo uploaded: generic mark with the initials, in the header and the tab icon.
    expect(screen.getByText('CS')).toBeInTheDocument()
    expect(decodeURIComponent(icon.href)).toContain('>CS</text>')
    icon.remove()

    const doorToDoor = screen.getByRole('article', { name: 'Puerta a puerta' })
    expect(within(doorToDoor).getByText(/15\.000 por lugar/)).toBeInTheDocument()
    expect(within(doorToDoor).getAllByText('lunes, miércoles y viernes')).toHaveLength(2)
    expect(within(doorToDoor).getByText(/03:00 · Rojas a Capital/)).toBeInTheDocument()
    expect(within(doorToDoor).getByRole('link', { name: 'Reservar viaje' })).toHaveAttribute(
      'href',
      '/registro',
    )

    const parcel = screen.getByRole('article', { name: 'Paquetería' })
    expect(within(parcel).getByText('Precio a cotizar según tu pedido')).toBeInTheDocument()
    expect(within(parcel).getByText('Viaja en las salidas de Puerta a puerta.')).toBeInTheDocument()

    const exclusive = screen.getByRole('article', { name: 'Viaje exclusivo' })
    expect(within(exclusive).getByText('martes y domingo')).toBeInTheDocument()
    expect(within(exclusive).getByText(/Horario a convenir/)).toBeInTheDocument()
  })

  it('signs up from a service and goes straight to it', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/users`, () => HttpResponse.json(customer, { status: 201 })),
      http.post(`${API}/sessions`, () => HttpResponse.json(customer, { status: 201 })),
      http.get(`${API}/offerings`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.click(await screen.findByRole('link', { name: 'Reservar viaje' }))
    expect(await screen.findByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument()
    await fillSignUp(user)

    await waitFor(() => expect(router.state.location.pathname).toBe('/reservar'))
  })

  it('can log in instead and still lands on the chosen service', async () => {
    server.use(
      anonymous,
      csrfHandler,
      http.post(`${API}/sessions`, () => HttpResponse.json(customer, { status: 201 })),
      http.get(`${API}/parcels/slots`, () => HttpResponse.json([])),
      http.get(`${API}/offerings`, () => HttpResponse.json([])),
    )
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.click(await screen.findByRole('link', { name: 'Enviar o retirar un paquete' }))
    await user.click(await screen.findByRole('link', { name: 'Ingresá' }))
    await user.type(await screen.findByLabelText('Teléfono'), '2474 123456')
    await user.type(screen.getByLabelText('Contraseña'), 'secret-pass')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/enviar-paquete'))
  })

  it('keeps working with generic branding when the company cannot be loaded', async () => {
    server.use(
      anonymous,
      http.get(`${API}/public/companies/test-company`, () =>
        problem(404, 'La empresa indicada no existe o no está activa.'),
      ),
    )

    renderApp('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los servicios.')
    expect(screen.getByRole('link', { name: 'Reservas' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'creá tu cuenta' })).toHaveAttribute(
      'href',
      '/registro',
    )
  })

  it('keeps the customer home for logged-in customers', async () => {
    server.use(http.get(`${API}/users/me`, () => HttpResponse.json(customer)))

    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Hola, Ana Pérez' })).toBeInTheDocument()
  })
})
