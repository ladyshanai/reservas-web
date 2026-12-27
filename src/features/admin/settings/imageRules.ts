export const IMAGE_TYPES = 'image/jpeg,image/png'

export interface ImageLimit {
  /** How messages call it, with its article: "El logo". */
  readonly name: string
  readonly maxMegabytes: number
}

// Same limits as the backend, which checks the real content of the file.
export const LOGO_LIMIT: ImageLimit = { name: 'El logo', maxMegabytes: 2 }

/** Spanish error for a file that will surely be rejected, or null when it can be sent. */
export function imageError(file: File, { name, maxMegabytes }: ImageLimit): string | null {
  if (!IMAGE_TYPES.split(',').includes(file.type))
    return `${name} tiene que ser una imagen JPG o PNG.`
  return file.size > maxMegabytes * 1024 * 1024 ? `${name} pesa más de ${maxMegabytes} MB.` : null
}
