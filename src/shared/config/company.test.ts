import { afterEach, describe, expect, it, vi } from 'vitest'
import { findCompanySlug } from './company'

afterEach(() => vi.unstubAllEnvs())

describe('company of an address', () => {
  it('is the name right under the domain', () => {
    expect(findCompanySlug('viajes-del-sur.localhost')).toBe('viajes-del-sur')

    vi.stubEnv('VITE_BASE_DOMAIN', 'reservas.example')
    expect(findCompanySlug('viajes-del-sur.reservas.example')).toBe('viajes-del-sur')
  })

  it('is the one of the build in an address without a company', () => {
    expect(findCompanySlug('localhost')).toBe('test-company')

    vi.stubEnv('VITE_COMPANY_SLUG', '')
    expect(findCompanySlug('localhost')).toBeNull()
  })

  it('is nobody deeper than that, whatever the build says', () => {
    expect(findCompanySlug('a.b.localhost')).toBeNull()
  })
})
