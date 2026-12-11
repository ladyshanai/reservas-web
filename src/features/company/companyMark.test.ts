import { describe, expect, it } from 'vitest'
import { companyInitials, initialsIconUrl } from './companyMark'

describe('companyInitials', () => {
  it.each([
    ['CS viajes y comisiones', 'CS'],
    ['Traslados del Sur', 'TS'],
    ['remises la estrella', 'RE'],
    ['Única', 'Ú'],
    ['  <b>Hack</b> & Co ', 'BC'],
    ['', ''],
  ])('%s -> %s', (name, initials) => {
    expect(companyInitials(name)).toBe(initials)
  })
})

describe('initialsIconUrl', () => {
  it('builds an SVG icon with only letters inside', () => {
    const svg = decodeURIComponent(initialsIconUrl('C<S', '#0548B0', '#FDE718').split(',')[1])
    expect(svg).toContain('fill="#0548B0"')
    expect(svg).toContain('>CS</text>')
    expect(svg).not.toContain('<S')
  })
})
