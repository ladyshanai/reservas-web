import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Countdown, OptionCardGroup, QuantityField, ReviewSection } from '.'

function Passengers({ max }: { readonly max: number }) {
  const [value, setValue] = useState(1)
  return (
    <QuantityField
      label="Pasajeros"
      value={value}
      onChange={setValue}
      max={max}
      hint={`Quedan ${max} lugares`}
    />
  )
}

describe('QuantityField', () => {
  it('adds and removes one within the limits, without losing the focus', async () => {
    const user = userEvent.setup()
    render(<Passengers max={2} />)
    expect(screen.getByRole('group', { name: 'Pasajeros' })).toHaveAccessibleDescription(
      'Quedan 2 lugares',
    )
    const add = screen.getByRole('button', { name: 'Agregar uno' })
    const remove = screen.getByRole('button', { name: 'Quitar uno' })
    expect(remove).toHaveAttribute('aria-disabled', 'true')

    await user.click(add)
    await user.click(add)
    expect(screen.getByRole('status')).toHaveTextContent('2')
    expect(add).toHaveAttribute('aria-disabled', 'true')
    expect(add).toHaveFocus()

    await user.click(remove)
    await user.click(remove)
    expect(screen.getByRole('status')).toHaveTextContent('1')
  })
})

describe('OptionCardGroup', () => {
  it('chooses with the keyboard, describes each option and skips the disabled ones', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <OptionCardGroup
        legend="Tamaño"
        name="size"
        onChange={(event) => onChange(event.target.value)}
        error="Elegí un tamaño"
        options={[
          { value: 'S', label: 'Chico', description: 'Entra en una mochila', detail: '$ 8.000' },
          { value: 'M', label: 'Mediano', description: 'Sin precio', isDisabled: true },
          { value: 'L', label: 'Grande' },
        ]}
      />,
    )
    expect(screen.getByRole('group', { name: 'Tamaño' })).toHaveAccessibleDescription(
      'Elegí un tamaño',
    )
    expect(screen.getByRole('radio', { name: 'Chico' })).toHaveAccessibleDescription(
      'Entra en una mochila $ 8.000',
    )
    expect(screen.getByRole('radio', { name: 'Mediano' })).toBeDisabled()

    await user.tab()
    await user.keyboard('[Space]')
    expect(onChange).toHaveBeenLastCalledWith('S')
    await user.keyboard('[ArrowDown]')
    expect(onChange).toHaveBeenLastCalledWith('L')
  })
})

describe('ReviewSection', () => {
  it('shows the data there is and goes back to edit it', async () => {
    const onEdit = vi.fn()
    render(
      <ReviewSection
        title="Viaje"
        items={[{ label: 'Origen', value: 'San Martín 123' }, false]}
        onEdit={onEdit}
      />,
    )
    expect(screen.getByRole('definition')).toHaveTextContent('San Martín 123')
    await userEvent.click(screen.getByRole('button', { name: 'Editar Viaje' }))
    expect(onEdit).toHaveBeenCalledOnce()
  })
})

describe('Countdown', () => {
  const advance = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000))

  it('counts down, speaks only at 5 and 1 minutes, and finishes once', () => {
    vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00Z') })
    const onFinish = vi.fn()
    render(
      <Countdown label="Tiempo para pagar" deadline="2026-12-27T12:06:00Z" onFinish={onFinish} />,
    )
    const timer = screen.getByRole('timer', { name: 'Tiempo para pagar' })
    expect(timer).toHaveTextContent('06:00')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    advance(60)
    expect(timer).toHaveTextContent('05:00')
    expect(screen.getByRole('status')).toHaveTextContent('Quedan menos de 5 minutos')
    advance(241)
    expect(timer).toHaveTextContent('00:59')
    expect(screen.getByRole('status')).toHaveTextContent('Queda menos de 1 minuto')

    advance(120)
    expect(timer).toHaveTextContent('00:00')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(onFinish).toHaveBeenCalledOnce()
  })

  it('goes by the clock of the server when the one of the device is wrong', () => {
    vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00Z') })
    render(
      <Countdown
        label="Tiempo para pagar"
        deadline="2026-12-27T12:30:00Z"
        clockOffsetMs={10 * 60_000}
        onFinish={() => undefined}
      />,
    )
    expect(screen.getByRole('timer')).toHaveTextContent('20:00')
  })
})
