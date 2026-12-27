import { ImagePlus } from 'lucide-react'
import { useId, useState, type ChangeEvent } from 'react'
import { Alert, buttonClasses } from '../../../shared/ui'
import { photosError } from '../photoRules'

export interface AddPhotosButtonProps {
  /** How many more fit in the parcel. */
  readonly remaining: number
  readonly isUploading?: boolean
  readonly onAdd: (photos: readonly File[]) => void
}

/** Chooses photos and checks them: only good ones reach onAdd. */
export function AddPhotosButton({ remaining, isUploading = false, onAdd }: AddPhotosButtonProps) {
  const inputId = useId()
  const [error, setError] = useState<string | null>(null)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    // Allows choosing the same file again after an error.
    event.target.value = ''
    if (files.length === 0) return
    const found = photosError(files, remaining)
    setError(found)
    if (!found) onAdd(files)
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={inputId}
        className={`${buttonClasses({ variant: 'secondary' })} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand`}
      >
        <ImagePlus aria-hidden className="size-4" />
        {isUploading ? 'Subiendo fotos…' : 'Agregar fotos'}
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          className="sr-only"
          disabled={isUploading}
          onChange={handleChange}
        />
      </label>
      <p className="text-sm text-ink-muted">
        JPG o PNG, hasta 5 MB cada una. Podés agregar {remaining} más.
      </p>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  )
}
