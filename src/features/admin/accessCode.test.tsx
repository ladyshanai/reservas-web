import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { API, admin, csrfHandler, loggedInAs, problem } from '../../test/handlers'
import { parcelSearch } from '../../test/parcelSearch'
import { parcelFixture } from '../../test/publicApi'
import { renderApp } from '../../test/renderApp'
import { server } from '../../test/server'

const ana = { name: 'Ana Pérez', phone: '2474 111222', email: null }
const parcel = parcelFixture({ status: 'CONFIRMED', quotedPrice: 8000 })
const ACCESS_CODES = `${API}/admin/bookings/${parcel.bookingId}/access-codes`

function issued(accessCode: string) {
  return HttpResponse.json(
    { accessCode, expiresAt: new Date(Date.now() + 1_800_000).toISOString() },
    { status: 201 },
  )
}

async function openDialog() {
  const user = userEvent.setup()
  renderApp('/admin/paquetes?estado=CONFIRMED')
  await user.click(await screen.findByRole('button', { name: 'Dar acceso' }))
  return { user, dialog: await screen.findByRole('dialog', { name: 'Dar acceso a la reserva' }) }
}

describe('giving a customer access to their booking', () => {
  beforeEach(() => {
    server.use(
      parcelSearch(() => [{ customer: ana, offeringName: 'Paquetería', parcel }]),
      loggedInAs(admin),
      csrfHandler,
    )
  })

  it('makes a code only when asked, and it is gone when the dialog closes', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(ACCESS_CODES, async ({ request }) => {
        bodies.push(await request.json())
        return issued('K7MQ3XPA')
      }),
    )
    const { user, dialog } = await openDialog()
    expect(within(dialog).getByText(/solo si estás seguro de que es el cliente/)).toBeVisible()
    expect(bodies).toEqual([])

    await user.click(within(dialog).getByRole('button', { name: 'Generar código de acceso' }))

    expect(await within(dialog).findByLabelText('Código de acceso')).toHaveTextContent('K7MQ 3XPA')
    expect(within(dialog).getByText(/Sirve una sola vez, hasta las/)).toBeInTheDocument()
    expect(bodies).toEqual([{ revokePrevious: false }])

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByText('K7MQ 3XPA')).not.toBeInTheDocument())
  })

  it('closes the previous accesses when the customer lost the device', async () => {
    let body: unknown
    server.use(
      http.post(ACCESS_CODES, async ({ request }) => {
        body = await request.json()
        return issued('K7MQ3XPA')
      }),
    )
    const { user, dialog } = await openDialog()

    await user.click(within(dialog).getByRole('checkbox', { name: /Perdió el teléfono/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Generar código de acceso' }))

    expect(await within(dialog).findByLabelText('Código de acceso')).toBeInTheDocument()
    expect(body).toEqual({ revokePrevious: true })
  })

  it('shows why the backend did not make one', async () => {
    const tooLate = 'El viaje ya pasó hace demasiado tiempo.'
    server.use(http.post(ACCESS_CODES, () => problem(422, tooLate)))
    const { user, dialog } = await openDialog()

    await user.click(within(dialog).getByRole('button', { name: 'Generar código de acceso' }))

    expect(await within(dialog).findByText(tooLate)).toBeInTheDocument()
  })
})
