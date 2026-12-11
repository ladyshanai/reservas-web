import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextField } from './TextField'

describe('TextField', () => {
  it('links the label to the input', () => {
    render(<TextField label="Teléfono" />)

    expect(screen.getByLabelText('Teléfono')).toBeInTheDocument()
  })

  it('marks the input as invalid and describes it with the error', () => {
    render(<TextField label="Teléfono" error="El teléfono es obligatorio." />)

    const input = screen.getByLabelText('Teléfono')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('El teléfono es obligatorio.')
  })
})
