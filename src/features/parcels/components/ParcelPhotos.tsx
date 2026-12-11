import { parcelPhotoUrl } from '../api/parcelsApi'

export interface ParcelPhotosProps {
  readonly parcelId: number
  readonly photoIds: readonly number[]
}

/** Thumbnails; each one opens the full photo (same origin, so the session cookie protects it). */
export function ParcelPhotos({ parcelId, photoIds }: ParcelPhotosProps) {
  if (photoIds.length === 0) {
    return null
  }
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Fotos del paquete">
      {photoIds.map((photoId, index) => {
        const url = parcelPhotoUrl(parcelId, photoId)
        return (
          <li key={photoId}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <img
                src={url}
                alt={`Foto ${index + 1} del paquete`}
                className="size-20 rounded-lg object-cover"
                loading="lazy"
              />
            </a>
          </li>
        )
      })}
    </ul>
  )
}
