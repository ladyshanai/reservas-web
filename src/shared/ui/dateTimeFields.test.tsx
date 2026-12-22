import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { freezeToday } from '../../test/publicApi'
import { DateField } from './DateField'
import { maskDate, maskTime } from './inputMasks'
import { TimeField } from './TimeField'

function DateForm({
  initial = '',
  min,
  onValue,
}: {
  readonly initial?: string
  readonly min?: string
  readonly onValue: (value: string) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <DateField
        label="Desde"
        value={value}
        min={min}
        onChange={(next) => {
          setValue(next)
          onValue(next)
        }}
      />
      <button type="button" onClick={() => setValue('')}>
        Limpiar
      </button>
    </>
  )
}

describe('DateField', () => {
  it('adds the slashes while typing and gives the ISO date', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<DateForm onValue={onValue} />)

    await user.type(screen.getByLabelText('Desde'), '24122026')

    expect(screen.getByLabelText('Desde')).toHaveValue('24/12/2026')
    expect(onValue).toHaveBeenLastCalledWith('2026-12-24')
  })

  it('gives the text as typed when it is not a real date, so the form can reject it', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<DateForm onValue={onValue} />)

    await user.type(screen.getByLabelText('Desde'), '31/02/2026')

    expect(onValue).toHaveBeenLastCalledWith('31/02/2026')
  })

  it('can be erased character by character', async () => {
    const user = userEvent.setup()
    render(<DateForm initial="2026-12-24" onValue={vi.fn()} />)

    const input = screen.getByLabelText('Desde')
    expect(input).toHaveValue('24/12/2026')
    await user.type(input, '{Backspace>10/}')
    expect(input).toHaveValue('')
  })

  it('follows the form when it is reset', async () => {
    const user = userEvent.setup()
    render(<DateForm initial="2026-12-24" onValue={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Limpiar' }))
    expect(screen.getByLabelText('Desde')).toHaveValue('')
  })

  it('picks a day from the calendar, never before the first allowed one', async () => {
    freezeToday()
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(<DateForm min="2026-12-10" onValue={onValue} />)

    await user.click(screen.getByRole('button', { name: 'Abrir calendario: Desde' }))
    const dialog = screen.getByRole('dialog', { name: 'Desde' })
    const past = within(dialog).getByRole('button', { name: /^miércoles 9 de diciembre/ })
    expect(past).toHaveAttribute('aria-disabled', 'true')
    await user.click(past)
    expect(onValue).not.toHaveBeenCalled()

    // Arrow keys only move; Enter chooses.
    within(dialog).getByRole('button', { name: 'jueves 10 de diciembre' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(onValue).not.toHaveBeenCalled()
    await user.keyboard('{Enter}')

    expect(onValue).toHaveBeenCalledExactlyOnceWith('2026-12-11')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Desde')).toHaveValue('11/12/2026')
  })
})

describe('TimeField', () => {
  it('writes 24 h times with their colon and tidies them on leaving', async () => {
    const user = userEvent.setup()
    render(<TimeField label="Hora" />)
    const input = screen.getByLabelText('Hora')

    await user.type(input, '1630')
    expect(input).toHaveValue('16:30')

    await user.clear(input)
    await user.type(input, '330')
    await user.tab()
    expect(input).toHaveValue('03:30')
  })
})

describe('input masks', () => {
  it.each([
    ['5/', '05/'],
    ['5/1/2027', '05/01/2027'],
    ['24-12-2026', '24/12/2026'],
    ['24/122', '24/12/2'],
    ['', ''],
  ])('reads the date "%s" as "%s"', (typed, expected) => {
    expect(maskDate(typed)).toBe(expected)
  })

  it.each([
    ['3:', '03:'],
    ['163', '16:3'],
    ['16.30', '16:30'],
  ])('reads the time "%s" as "%s"', (typed, expected) => {
    expect(maskTime(typed)).toBe(expected)
  })
})
