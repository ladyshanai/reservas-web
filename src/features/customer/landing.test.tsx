import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { API, anonymous, company, problem } from '../../test/handlers'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

describe('public landing', () => {
  it('shows the company and its services to visitors', async () => {
    server.use(anonymous)
    const icon = document.createElement('link')
    icon.rel = 'icon'
    icon.href = '/favicon.svg'
    document.head.append(icon)

    renderApp('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: '¿Qué necesitás hacer?' }),
    ).toBeInTheDocument()
    // The question does not wait for the company; its services do.
    await screen.findAllByRole('article')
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

    const doorToDoor = screen.getByRole('article', { name: 'Viajar puerta a puerta' })
    expect(doorToDoor).toHaveTextContent(/\$\s?15\.000 por persona/)
    expect(within(doorToDoor).getByText('lunes, miércoles y viernes')).toBeInTheDocument()
    // The times and the routes are chosen in the calendar; the name of the service is already in the title.
    expect(doorToDoor).not.toHaveTextContent(/03:00|Rojas/)
    expect(within(doorToDoor).queryByText('Puerta a puerta')).not.toBeInTheDocument()

    const parcel = screen.getByRole('article', { name: 'Enviar o retirar un paquete' })
    expect(within(parcel).getByText('Paquetería')).toBeInTheDocument()
    expect(within(parcel).getByText('A cotizar según tu pedido')).toBeInTheDocument()
    expect(within(parcel).getByText('lunes, miércoles y viernes')).toBeInTheDocument()

    const exclusive = screen.getByRole('article', { name: 'Contratar un viaje privado' })
    expect(within(exclusive).getByText('Viaje exclusivo')).toBeInTheDocument()
    expect(within(exclusive).getByText('martes y domingo')).toBeInTheDocument()
    expect(exclusive).toHaveTextContent(/\$\s?90\.000 por vehículo/)
  })

  it.each([
    ['Viajar puerta a puerta', 'Reservar mi lugar', '/reservar'],
    ['Enviar o retirar un paquete', 'Solicitar envío', '/enviar-paquete'],
    ['Contratar un viaje privado', 'Reservar viaje privado', '/viaje-exclusivo'],
  ])('books "%s" with the only link of its card', async (title, action, path) => {
    server.use(anonymous)
    renderApp('/')

    const card = await screen.findByRole('article', { name: title })
    expect(within(card).getAllByRole('link')).toHaveLength(1)
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    expect(within(card).getByRole('link', { name: action })).toHaveAttribute('href', path)
  })

  it('points to "Mis reservas" for customers who already booked', async () => {
    server.use(anonymous)
    const user = userEvent.setup()
    const { router } = renderApp('/')

    await user.click(await screen.findByRole('link', { name: 'Mis reservas' }))

    expect(await screen.findByRole('heading', { name: 'Mis reservas' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/mi-reserva')
  })

  const companyIs = (changes: object) =>
    server.use(
      anonymous,
      http.get(`${API}/public/companies/test-company`, () =>
        HttpResponse.json({ ...company, ...changes }),
      ),
    )
  const only = (...codes: string[]) => ({
    offerings: company.offerings.filter(({ code }) => codes.includes(code)),
  })

  it('uses general texts while the company loaded nothing', async () => {
    server.use(anonymous)
    renderApp('/')

    const doorToDoor = await screen.findByRole('article', { name: 'Viajar puerta a puerta' })
    expect(within(doorToDoor).getByText(/^Te buscamos en tu domicilio/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: company.name })).toHaveTextContent('Reservas online.')
    // No published contact: nothing offers a chat.
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '¿Necesitás ayuda?' })).not.toBeInTheDocument()
    expect(screen.getByText(/confirmada hasta la hora de salida\.$/)).toBeInTheDocument()
    expect(
      screen.getByText('Puerta a puerta y Viaje exclusivo: se paga con Mercado Pago.'),
    ).toBeInTheDocument()
  })

  it('shows what the company loaded, as plain text', async () => {
    companyIs({
      tagline: 'Viajá <b>tranquilo</b>',
      terms: 'Una valija por persona.\n<a href="https://example.com">Más</a>',
      whatsapp: '2475408616',
      email: 'hola@example.com',
      cancellationNoticeHours: 24,
      paymentMethods: ['ONLINE', 'TRANSFER', 'CASH'],
      offerings: company.offerings.map((offering) => ({
        ...offering,
        description: `Lo nuestro: ${offering.name}`,
      })),
    })
    renderApp('/')

    expect(await screen.findByText('Viajá <b>tranquilo</b>')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('¿Qué necesitás hacer?')
    expect(screen.getByText('Lo nuestro: Paquetería')).toBeInTheDocument()
    expect(screen.queryByText(/^Te buscamos en tu domicilio/)).not.toBeInTheDocument()
    expect(screen.getByText(/Una valija por persona\./)).toHaveTextContent('<a href=')
    expect(screen.queryByRole('link', { name: 'Más' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/5492475408616',
    )
    expect(screen.getByText(/hasta 24 horas antes de la salida\.$/)).toBeInTheDocument()
    expect(
      screen.getByText(/se paga con Mercado Pago, transferencia o efectivo\.$/),
    ).toBeInTheDocument()
  })

  it('does not show a logo from an address that is not safe', async () => {
    companyIs({ logoUrl: 'javascript:alert(1)' })
    renderApp('/')

    await screen.findByRole('heading', { level: 1 })
    expect(document.querySelector('img')).toBeNull()
  })

  it.each([
    [['PARCEL'], /viaj|Mercado Pago/i],
    [['DOOR_TO_DOOR', 'EXCLUSIVE'], /paquete|cotiza/i],
  ])('only talks about the services it offers: %s', async (codes, otherServices) => {
    companyIs(only(...codes))
    renderApp('/')

    expect(await screen.findAllByRole('article')).toHaveLength(codes.length)
    expect(screen.getByRole('main')).not.toHaveTextContent(otherServices)
    // The name of the company is its own business.
    expect(screen.getByRole('region', { name: 'Condiciones del servicio' })).not.toHaveTextContent(
      otherServices,
    )
  })

  it('only promises what the company has', async () => {
    server.use(anonymous)
    renderApp('/')
    const reasons = await screen.findByRole('list', { name: 'Al reservar' })
    expect(reasons).toHaveTextContent('Sin crear una cuenta')
    expect(reasons).toHaveTextContent('Pago con Mercado Pago en los viajes')
  })

  it('does not name a way to pay that the company does not take', async () => {
    companyIs({ paymentMethods: ['TRANSFER', 'CASH'] })
    renderApp('/')
    expect(await screen.findByRole('list', { name: 'Al reservar' })).not.toHaveTextContent(
      'Mercado Pago',
    )
  })

  it('shows the name of a service and the lowest price when they add something', async () => {
    companyIs({
      offerings: company.offerings.map((offering) => ({
        ...offering,
        name: offering.code === 'DOOR_TO_DOOR' ? 'Combi directa' : offering.name,
        priceVaries: true,
      })),
    })
    renderApp('/')

    const card = await screen.findByRole('article', { name: 'Viajar puerta a puerta' })
    expect(within(card).getByText('Combi directa')).toBeInTheDocument()
    expect(card).toHaveTextContent(/Desde \$\s?15\.000 por persona/)
  })

  it('says it when no service takes bookings', async () => {
    companyIs({ offerings: [] })
    renderApp('/')

    expect(
      await screen.findByRole('heading', { name: 'Reservas online de CS viajes y comisiones' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/no estamos tomando reservas nuevas/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Cómo reservar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ver servicios' })).not.toBeInTheDocument()
  })

  it.each(['/', '/reservar'])(
    'keeps working at %s when the company cannot be loaded, and tries again',
    async (path) => {
      const user = userEvent.setup()
      let calls = 0
      server.use(
        anonymous,
        http.get(`${API}/public/companies/test-company`, () => {
          calls += 1
          return problem(500, 'Algo salió mal.')
        }),
      )
      renderApp(path)

      expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los servicios.')
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Reservas online')
      expect(screen.getByRole('link', { name: 'Reservas' })).toBeInTheDocument()
      const callsUntilTheError = calls
      await new Promise((resolve) => setTimeout(resolve, 100))
      expect(calls).toBe(callsUntilTheError)

      server.use(http.get(`${API}/public/companies/test-company`, () => HttpResponse.json(company)))
      await user.click(screen.getByRole('button', { name: 'Reintentar' }))
      expect(await screen.findByRole('link', { name: 'CS viajes y comisiones' })).toBeVisible()
      expect(screen.queryByText('No pudimos cargar los servicios.')).not.toBeInTheDocument()
    },
  )
})
