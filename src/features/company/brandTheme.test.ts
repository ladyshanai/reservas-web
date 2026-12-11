import { describe, expect, it } from 'vitest'
import { safeColor, safeLogoUrl } from './hooks/useBrandTheme'

describe('brand theme guards', () => {
  it.each(['#0548B0', '#fde718'])('accepts color %s', (color) => {
    expect(safeColor(color)).toBe(color)
  })

  it.each(['red', '#fff', '#0548B0;background:url(x)', 'url(x)', '', null])(
    'rejects color %s',
    (color) => {
      expect(safeColor(color)).toBeNull()
    },
  )

  it.each(['https://cdn.example.com/logo.png', '/logo.svg'])('accepts logo %s', (url) => {
    expect(safeLogoUrl(url)).toBe(url)
  })

  it.each([
    'javascript:alert(1)',
    'data:image/svg+xml,x',
    'http://x.com/l.png',
    '//evil.com/l.png',
  ])('rejects logo %s', (url) => {
    expect(safeLogoUrl(url)).toBeNull()
  })
})
