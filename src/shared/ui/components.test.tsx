import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Inbox } from 'lucide-react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StatusBadge } from '../booking/StatusBadge'
import { Alert } from './Alert'
import { EmptyState } from './EmptyState'
import { FilterTabs } from './FilterTabs'
import { NavTabs } from './NavTabs'
import { SelectField } from './SelectField'
import { Stepper } from './Stepper'
import { TOAST_DURATION_MS, ToastProvider } from './toast/ToastProvider'
import { useToast } from './toast/toastContext'

describe('Stepper', () => {
  it('tells which step of how many is the current one', () => {
    render(<Stepper steps={['Fecha', 'Tus datos', 'Pago', 'Listo']} current={1} />)

    const nav = screen.getByRole('navigation', { name: 'Paso 2 de 4' })
    const steps = within(nav).getAllByRole('listitem')
    expect(steps[1]).toHaveAttribute('aria-current', 'step')
    expect(steps[0]).toHaveTextContent('Fecha (listo)')
    expect(steps[2]).not.toHaveAttribute('aria-current')
  })
})

describe('NavTabs', () => {
  it('marks the tab of the current page', async () => {
    const tabs = [
      { to: '/a', label: 'Primera' },
      { to: '/b', label: 'Segunda' },
    ]
    const router = createMemoryRouter(
      [{ path: '*', element: <NavTabs label="Secciones" tabs={tabs} /> }],
      {
        initialEntries: ['/b'],
      },
    )
    render(<RouterProvider router={router} />)

    const nav = screen.getByRole('navigation', { name: 'Secciones' })
    expect(within(nav).getByRole('link', { name: 'Segunda' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Primera' })).not.toHaveAttribute('aria-current')
  })
})

describe('FilterTabs', () => {
  it('presses one option at a time and shows the known counters', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <FilterTabs
        label="Estado"
        value="open"
        onChange={onChange}
        tabs={[
          { value: 'open', label: 'Pedida', count: 3 },
          { value: 'done', label: 'Completada' },
        ]}
      />,
    )

    const group = screen.getByRole('group', { name: 'Estado' })
    expect(within(group).getByRole('button', { name: 'Pedida 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(within(group).getByRole('button', { name: 'Completada' }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('done')
  })
})

describe('feedback components', () => {
  it('shows an empty state with its title and description', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No hay bloqueos"
        description="Todavía no cargaste ninguno."
      />,
    )

    expect(screen.getByText('No hay bloqueos')).toBeInTheDocument()
    expect(screen.getByText('Todavía no cargaste ninguno.')).toBeInTheDocument()
  })

  it('announces errors right away and other alerts politely, with a title', () => {
    render(
      <>
        <Alert tone="error">Falló</Alert>
        <Alert tone="warning" title="Atención">
          Revisá los datos
        </Alert>
      </>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Falló')
    expect(screen.getByRole('status')).toHaveTextContent('AtenciónRevisá los datos')
  })

  it('names the booking status in words', () => {
    render(<StatusBadge status="PENDING_PAYMENT" />)

    expect(screen.getByText('Pago pendiente')).toBeInTheDocument()
  })

  it('describes a select with its hint and error', () => {
    render(
      <SelectField
        label="Servicio"
        hint="Elegí uno"
        error="Falta el servicio"
        options={[{ value: '1', label: 'Puerta a puerta' }]}
      />,
    )

    const select = screen.getByRole('combobox', { name: 'Servicio' })
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAccessibleDescription('Elegí uno Falta el servicio')
  })
})

function ShowToast() {
  const toast = useToast()
  return (
    <button type="button" onClick={() => toast.show({ title: 'Bloqueo creado' })}>
      Guardar
    </button>
  )
}

describe('toasts', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows a toast in a live region and hides it after a while', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <ShowToast />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    const region = screen.getByRole('region', { name: 'Notificaciones' })
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(within(region).getByText('Bloqueo creado')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS)
    })
    expect(within(region).queryByText('Bloqueo creado')).not.toBeInTheDocument()
  })

  it('can be closed by hand', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <ShowToast />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await user.click(screen.getByRole('button', { name: 'Cerrar notificación' }))

    expect(screen.queryByText('Bloqueo creado')).not.toBeInTheDocument()
  })

  it('needs the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<ShowToast />)).toThrow('ToastProvider')
    vi.restoreAllMocks()
  })
})
