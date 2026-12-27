import { describe, expect, it } from 'vitest'
import { isReadablePrimary, readableTextOn, readableTone, safeColor } from './brandColors'
import { safeImageUrl } from './hooks/useBrandTheme'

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
    expect(safeImageUrl(url)).toBe(url)
  })

  it.each([
    'javascript:alert(1)',
    'data:image/svg+xml,x',
    'http://x.com/l.png',
    '//evil.com/l.png',
  ])('rejects logo %s', (url) => {
    expect(safeImageUrl(url)).toBeNull()
  })

  it.each([
    ['#1d4ed8', '#ffffff'],
    ['#0548b0', '#ffffff'],
    ['#facc15', '#0f172a'],
    ['#fde718', '#0f172a'],
  ])('picks a readable text color on %s', (background, text) => {
    expect(readableTextOn(background)).toBe(text)
  })
})

describe('primary color', () => {
  it.each([
    ['#0548B0', true],
    ['#000000', true],
    ['#FACC15', false],
    ['#FFFFFF', false],
  ])('%s can be read on the website: %s', (color, expected) => {
    expect(isReadablePrimary(color)).toBe(expected)
  })

  it.each(['#FACC15', '#FFFFFF', '#93C5FD'])(
    'offers a darker tone of %s that can be read',
    (color) => {
      expect(readableTone(color)).toMatch(/^#[0-9a-f]{6}$/)
      expect(isReadablePrimary(readableTone(color))).toBe(true)
    },
  )

  it('keeps a color that can already be read', () => {
    expect(readableTone('#0548B0')).toBe('#0548B0')
  })
})
