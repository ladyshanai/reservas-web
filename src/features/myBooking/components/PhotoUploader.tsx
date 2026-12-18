import { useId, useState, type ChangeEvent } from 'react'
import type { BookingAccess } from '../../../shared/booking/types'
import { Alert } from '../../../shared/ui'
import { MAX_PHOTOS_PER_PARCEL, photoError } from '../../parcels'
import { useUploadParcelPhotos } from '../hooks/useMyBooking'

export interface PhotoUploaderProps {
  readonly access: BookingAccess
  readonly currentCount: number
}

export function PhotoUploader({ access, currentCount }: PhotoUploaderProps) {
  const inputId = useId()
  const upload = useUploadParcelPhotos(access)
  const [validationError, setValidationError] = useState<string | null>(null)
  const remaining = MAX_PHOTOS_PER_PARCEL - currentCount

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    // Allows choosing the same file again after an error.
    event.target.value = ''
    if (files.length === 0) {
      return
    }
    const error =
      files.length > remaining
        ? `Podés agregar ${remaining === 1 ? '1 foto más' : `${remaining} fotos más`}.`
        : (files.map(photoError).find((message) => message !== null) ?? null)
    setValidationError(error)
    if (!error) {
      upload.mutate(files)
    }
  }

  if (remaining <= 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={inputId}
        className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-brand bg-white px-4 py-2 font-semibold text-brand focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand"
      >
        {upload.isPending ? 'Subiendo fotos…' : 'Agregar fotos'}
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          className="sr-only"
          disabled={upload.isPending}
          onChange={handleChange}
        />
      </label>
      <p className="text-sm text-slate-600">
        JPG o PNG, hasta 5 MB cada una. Podés agregar {remaining} más.
      </p>
      {validationError && <Alert tone="error">{validationError}</Alert>}
      {upload.isError && <Alert tone="error">{upload.error.message}</Alert>}
    </div>
  )
}
