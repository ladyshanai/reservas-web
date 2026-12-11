import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { anonymous } from '../test/handlers'
import { server } from '../test/server'
import { App } from './App'

describe('App', () => {
  it('starts on the company page when there is no session', async () => {
    server.use(anonymous)

    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Bienvenido a CS viajes y comisiones' }),
    ).toBeInTheDocument()
  })
})
