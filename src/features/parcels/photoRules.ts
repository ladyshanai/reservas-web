/**
 * Same limits as the backend. Checking them here only saves a useless upload:
 * the backend validates the real content (magic bytes) and re-encodes every photo.
 */
export const MAX_PHOTOS_PER_PARCEL = 5
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES: ReadonlySet<string> = new Set(['image/jpeg', 'image/png'])

/** What is wrong with the chosen photos, if anything; remaining: how many more fit in the parcel. */
export function photosError(files: readonly File[], remaining: number): string | null {
  if (files.length > remaining) {
    return `Podés agregar ${remaining === 1 ? '1 foto más' : `${remaining} fotos más`}.`
  }
  return files.map(photoError).find((message) => message !== null) ?? null
}

/** Spanish error for a file that will surely be rejected, or null when it can be sent. */
export function photoError(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return `"${file.name}" no es una foto JPG o PNG.`
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `"${file.name}" pesa más de 5 MB.`
  }
  return null
}
