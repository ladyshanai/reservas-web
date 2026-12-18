import { describe, expect, it } from 'vitest'
import { safeRedirectPath } from './safeRedirect'

describe('safeRedirectPath', () => {
  it.each(['/admin', '/bookings?page=2'])('accepts internal path %s', (path) => {
    expect(safeRedirectPath(path)).toBe(path)
  })

  it.each(['https://evil.com', '//evil.com', '/\\evil.com', 'admin', '', undefined, 42])(
    'rejects %s',
    (target) => {
      expect(safeRedirectPath(target)).toBe('/')
    },
  )

  it('uses the given fallback for unsafe targets', () => {
    expect(safeRedirectPath('//evil.com', '/admin')).toBe('/admin')
  })
})
