import { describe, expect, it } from 'vitest'
import { MAX_PHOTO_BYTES, photoError } from './photoRules'

function file(name: string, type: string, size: number): File {
  const parcelFile = new File(['x'], name, { type })
  Object.defineProperty(parcelFile, 'size', { value: size })
  return parcelFile
}

describe('photoError', () => {
  it('accepts JPG and PNG up to 5 MB', () => {
    expect(photoError(file('a.jpg', 'image/jpeg', MAX_PHOTO_BYTES))).toBeNull()
    expect(photoError(file('b.png', 'image/png', 1000))).toBeNull()
  })

  it('rejects other formats and bigger files', () => {
    expect(photoError(file('c.gif', 'image/gif', 1000))).toBe('"c.gif" no es una foto JPG o PNG.')
    expect(photoError(file('d.jpg', 'image/jpeg', MAX_PHOTO_BYTES + 1))).toBe(
      '"d.jpg" pesa más de 5 MB.',
    )
  })
})
