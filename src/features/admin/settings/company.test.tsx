import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import {
  admin,
  adminOfferings,
  API,
  company,
  csrfHandler,
  loggedInAs,
  problem,
} from '../../../test/handlers'
import { renderApp } from '../../../test/renderApp'
import { server } from '../../../test/server'
import type { CompanyHome, CompanyProfile } from './types'

const saved: CompanyProfile = {
  name: company.name,
  primaryColor: '#0548B0',
  secondaryColor: '#FDE718',
  logoUrl: null,
}
const LOGO_URL = `${API}/public/companies/test-company/logo?v=abc`

const NO_HOME: CompanyHome = { tagline: null, terms: null }

const asAdmin = [
  loggedInAs(admin),
  csrfHandler,
  http.get(`${API}/admin/offerings`, () => HttpResponse.json(adminOfferings())),
  http.get(`${API}/admin/company/home`, () => HttpResponse.json(NO_HOME)),
  http.get(`${API}/admin/company/contact`, () =>
    HttpResponse.json({ whatsapp: null, email: null }),
  ),
]

async function openCompany(profile: CompanyProfile = saved) {
  const sent: unknown[] = []
  server.use(
    http.get(`${API}/admin/company/profile`, () => HttpResponse.json(profile)),
    http.put(`${API}/admin/company/profile`, async ({ request }) => {
      const body = (await request.json()) as CompanyProfile
      sent.push(body)
      return HttpResponse.json({ ...profile, ...body })
    }),
    ...asAdmin,
  )
  const user = userEvent.setup({ applyAccept: false })
  renderApp('/admin/configuracion/empresa')
  const name = await screen.findByLabelText('Nombre de la empresa')
  return { user, sent, name }
}

describe('company brand', () => {
  it('saves name and colors, and the panel shows them at once', async () => {
    const { user, sent, name } = await openCompany()

    await user.clear(name)
    await user.type(name, 'Traslados del Sur')
    await user.clear(screen.getByLabelText('Color principal'))
    await user.type(screen.getByLabelText('Color principal'), '#7C2D12')
    await user.dblClick(screen.getByRole('button', { name: 'Guardar nombre y colores' }))

    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(sent).toEqual([
      { name: 'Traslados del Sur', primaryColor: '#7C2D12', secondaryColor: '#FDE718' },
    ])
    expect(screen.getAllByRole('link', { name: 'Traslados del Sur' }).length).toBeGreaterThan(0)
    expect(document.documentElement.style.getPropertyValue('--color-brand')).toBe('#7C2D12')
  })

  it('offers a darker tone when the primary color cannot be read', async () => {
    const { user, sent } = await openCompany()
    const color = screen.getByLabelText('Color principal')

    await user.clear(color)
    await user.type(color, '#FACC15')
    await user.click(screen.getByRole('button', { name: 'Guardar nombre y colores' }))
    expect(await screen.findByText('Es muy claro para leerse en la web')).toBeInTheDocument()
    expect(sent).toEqual([])

    await user.click(screen.getByRole('button', { name: /Usar un tono más oscuro/ }))
    expect(screen.queryByRole('button', { name: /tono más oscuro/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Guardar nombre y colores' }))
    await waitFor(() => expect(sent).toHaveLength(1))
  })

  it('does not send what is not a color', async () => {
    const { user, sent } = await openCompany()
    const color = screen.getByLabelText('Color secundario')

    await user.clear(color)
    await user.type(color, 'rojo')
    await user.click(screen.getByRole('button', { name: 'Guardar nombre y colores' }))

    expect(await screen.findByText('Escribí un color como #1D4ED8')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('uploads a logo and lets take it out', async () => {
    let current = saved
    const { user } = await openCompany()
    server.use(
      http.get(`${API}/admin/company/profile`, () => HttpResponse.json(current)),
      http.put(`${API}/admin/company/logo`, () => {
        current = { ...saved, logoUrl: LOGO_URL }
        return HttpResponse.json(current)
      }),
      http.delete(`${API}/admin/company/logo`, () => {
        current = saved
        return HttpResponse.json(current)
      }),
    )

    await user.upload(
      screen.getByLabelText('Subir logo'),
      new File(['x'], 'logo.png', { type: 'image/png' }),
    )
    expect(await screen.findByText('Logo guardado')).toBeInTheDocument()
    expect(document.querySelectorAll(`img[src="${LOGO_URL}"]`).length).toBeGreaterThan(1)

    await user.click(await screen.findByRole('button', { name: 'Quitar logo' }))
    await user.click(screen.getByRole('button', { name: 'Sí, quitar' }))
    expect(await screen.findByText('Logo quitado')).toBeInTheDocument()
    await waitFor(() => expect(document.querySelector(`img[src="${LOGO_URL}"]`)).toBeNull())
  })

  it('says why a file cannot be the logo', async () => {
    const { user } = await openCompany()
    const input = screen.getByLabelText('Subir logo')

    await user.upload(input, new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }))
    expect(await screen.findByText('El logo tiene que ser una imagen JPG o PNG.')).toBeVisible()
    await user.upload(
      input,
      new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'logo.png', { type: 'image/png' }),
    )
    expect(await screen.findByText('El logo pesa más de 2 MB.')).toBeVisible()

    server.use(
      http.put(`${API}/admin/company/logo`, () => problem(422, 'El archivo no es una imagen.')),
    )
    await user.upload(input, new File(['x'], 'logo.png', { type: 'image/png' }))
    expect(await screen.findByText('El archivo no es una imagen.')).toBeVisible()
  })

  it('opens from the old address of the contact', async () => {
    server.use(
      http.get(`${API}/admin/company/profile`, () => HttpResponse.json(saved)),
      ...asAdmin,
    )
    renderApp('/admin/configuracion/contacto')

    expect(await screen.findByLabelText('Nombre de la empresa')).toBeInTheDocument()
    expect(await screen.findByLabelText('WhatsApp')).toBeInTheDocument()
  })
})

describe('home page of the website', () => {
  async function openHome(home: CompanyHome = NO_HOME) {
    let current = home
    const sent: unknown[] = []
    const save = (changes: Partial<CompanyHome>) => {
      current = { ...current, ...changes }
      return HttpResponse.json(current)
    }
    server.use(
      http.get(`${API}/admin/company/home`, () => HttpResponse.json(current)),
      http.put(`${API}/admin/company/home`, async ({ request }) => {
        const body = (await request.json()) as { tagline: string; terms: string }
        sent.push(body)
        return save({ tagline: body.tagline || null, terms: body.terms || null })
      }),
    )
    const { user } = await openCompany()
    // openCompany adds its own handlers in front, the empty home among them.
    server.use(http.get(`${API}/admin/company/home`, () => HttpResponse.json(current)))
    const tagline = await screen.findByLabelText('Frase de la empresa')
    return { user, sent, tagline }
  }

  it('saves the phrase and the conditions', async () => {
    const { user, sent, tagline } = await openHome()
    expect(tagline).toHaveValue('')

    await user.type(tagline, '  Viajá tranquilo ')
    await user.type(screen.getByLabelText('Condiciones'), 'Una valija.{Enter}Mascotas, no.')
    await user.dblClick(screen.getByRole('button', { name: 'Guardar textos' }))

    expect(await screen.findByText('Textos guardados')).toBeInTheDocument()
    expect(sent).toEqual([{ tagline: 'Viajá tranquilo', terms: 'Una valija.\nMascotas, no.' }])
    expect(tagline).toHaveValue('Viajá tranquilo')
  })

  it('shows under its field what the server rejects', async () => {
    const { user, tagline } = await openHome()
    server.use(
      http.put(`${API}/admin/company/home`, () =>
        HttpResponse.json(
          {
            status: 400,
            detail: 'Revisá los datos.',
            errors: { tagline: 'Usá hasta 80 caracteres' },
          },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )

    await user.type(tagline, 'Hola')
    await user.click(screen.getByRole('button', { name: 'Guardar textos' }))

    expect(await screen.findByText('Usá hasta 80 caracteres')).toBeInTheDocument()
    expect(tagline).toHaveAccessibleDescription(/Usá hasta 80 caracteres/)
  })
})

describe('booking rules', () => {
  const rules = {
    dailyBookingLimit: 4,
    paymentMinutes: 30,
    manualPaymentHours: 24,
    cancellationNoticeHours: 0,
  }

  async function openRules(offerings = adminOfferings()) {
    const sent: { path: string; body: unknown }[] = []
    const keep = async ({ request }: { request: Request }) => {
      const body = await request.json()
      sent.push({ path: new URL(request.url).pathname.replace(API, ''), body })
      return HttpResponse.json(body)
    }
    server.use(
      http.get(`${API}/admin/offerings`, () => HttpResponse.json(offerings)),
      http.get(`${API}/admin/company/booking-rules`, () => HttpResponse.json(rules)),
      http.put(`${API}/admin/company/booking-rules`, keep),
      http.put(`${API}/admin/offerings/:id/booking-rules`, keep),
      ...asAdmin,
    )
    const user = userEvent.setup()
    renderApp('/admin/configuracion/reservas')
    await screen.findByText('Para todas las reservas')
    return { user, sent }
  }

  it('saves the rules of the company', async () => {
    const { user, sent } = await openRules()
    const notice = screen.getByLabelText('Horas de anticipación para cancelar')
    expect(notice).toHaveValue(0)

    await user.clear(notice)
    await user.type(notice, '24')
    await user.click(screen.getAllByRole('button', { name: 'Guardar reglas' })[0])

    expect(await screen.findByText('Reglas guardadas')).toBeInTheDocument()
    expect(sent).toEqual([
      { path: '/admin/company/booking-rules', body: { ...rules, cancellationNoticeHours: 24 } },
    ])
  })

  it('does not send a number out of range or left empty', async () => {
    const { user, sent } = await openRules()

    await user.clear(screen.getByLabelText('Reservas por día y por teléfono'))
    await user.clear(screen.getByLabelText('Minutos para pagar online'))
    await user.type(screen.getByLabelText('Minutos para pagar online'), '10')
    await user.click(screen.getAllByRole('button', { name: 'Guardar reglas' })[0])

    expect(await screen.findByText('Indicá un número entre 1 y 20')).toBeInTheDocument()
    expect(screen.getByText('Indicá un número entre 15 y 120')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('saves the rules of one service', async () => {
    const { user, sent } = await openRules()
    const card = within(screen.getByRole('region', { name: 'Puerta a puerta' }))
    expect(card.getByText(/también valen para «Paquetería»/)).toBeInTheDocument()

    await user.clear(card.getByLabelText('Lugares por reserva'))
    await user.type(card.getByLabelText('Lugares por reserva'), '3')
    await user.click(card.getByRole('button', { name: 'Guardar reglas' }))

    expect(await screen.findByText('Ya valen para «Puerta a puerta».')).toBeInTheDocument()
    expect(sent).toEqual([
      {
        path: '/admin/offerings/1/booking-rules',
        body: { windowDays: 60, minNoticeHours: 0, maxSeats: 3 },
      },
    ])
  })

  it('only shows what each service has, and nothing of the disabled ones', async () => {
    await openRules(adminOfferings({ PARCEL: { status: 'DISABLED' } }))

    // An exclusive trip has no seats.
    const exclusive = within(screen.getByRole('region', { name: 'Viaje exclusivo' }))
    expect(exclusive.queryByLabelText('Lugares por reserva')).not.toBeInTheDocument()
    expect(screen.queryByText(/Paquetería/)).not.toBeInTheDocument()
  })
})
