import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './Button'

describe('Button', () => {
  it('is a non-submit button by default', () => {
    render(<Button>Reservar</Button>)

    expect(screen.getByRole('button', { name: 'Reservar' })).toHaveAttribute('type', 'button')
  })

  it('is disabled and busy while loading', () => {
    render(<Button isLoading>Reservar</Button>)

    const button = screen.getByRole('button', { name: 'Cargando…' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
