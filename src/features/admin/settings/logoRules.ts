/** Same limits as the backend, which checks the real content of the file. */
const MAX_LOGO_BYTES = 2 * 1024 * 1024
export const LOGO_TYPES = 'image/jpeg,image/png'

/** Spanish error for a file that will surely be rejected, or null when it can be sent. */
export function logoError(file: File): string | null {
  if (!LOGO_TYPES.split(',').includes(file.type))
    return 'El logo tiene que ser una imagen JPG o PNG.'
  return file.size > MAX_LOGO_BYTES ? 'El logo pesa más de 2 MB.' : null
}
