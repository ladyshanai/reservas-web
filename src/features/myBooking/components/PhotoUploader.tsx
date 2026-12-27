import { Alert } from '../../../shared/ui'
import { AddPhotosButton, MAX_PHOTOS_PER_PARCEL } from '../../parcels'
import { useUploadParcelPhotos } from '../hooks/useMyBooking'

export interface PhotoUploaderProps {
  readonly code: string
  readonly currentCount: number
}

export function PhotoUploader({ code, currentCount }: PhotoUploaderProps) {
  const upload = useUploadParcelPhotos(code)
  const remaining = MAX_PHOTOS_PER_PARCEL - currentCount
  if (remaining <= 0) return null
  return (
    <div className="flex flex-col gap-2">
      <AddPhotosButton
        remaining={remaining}
        isUploading={upload.isPending}
        onAdd={(photos) => upload.mutate(photos)}
      />
      {upload.isError && <Alert tone="error">{upload.error.message}</Alert>}
    </div>
  )
}
