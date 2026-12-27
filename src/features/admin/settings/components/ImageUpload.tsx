import type { UseMutationResult } from '@tanstack/react-query'
import { ImagePlus, Trash2 } from 'lucide-react'
import { useId, useState, type ChangeEvent } from 'react'
import { Alert, buttonClasses, ConfirmButton } from '../../../../shared/ui'
import { IMAGE_TYPES, imageError, type ImageLimit } from '../imageRules'

export interface ImageUploadProps {
  readonly limit: ImageLimit
  readonly hasImage: boolean
  readonly upload: ImageMutation<File>
  readonly remove: ImageMutation<void>
  readonly labels: {
    readonly upload: string
    readonly change: string
    readonly uploading: string
    readonly remove: string
    readonly removeQuestion: string
  }
}

type ImageMutation<TVariables> = Pick<
  UseMutationResult<unknown, Error, TVariables>,
  'mutate' | 'reset' | 'isPending' | 'error'
>

/** Buttons to load, change or take out an image. It is saved as soon as it is chosen. */
export function ImageUpload({ limit, hasImage, upload, remove, labels }: ImageUploadProps) {
  const inputId = useId()
  const [fileError, setFileError] = useState<string | null>(null)
  const isBusy = upload.isPending || remove.isPending
  const error = fileError ?? upload.error?.message ?? remove.error?.message

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Allows choosing the same file again after an error.
    event.target.value = ''
    if (!file) return
    const invalid = imageError(file, limit)
    setFileError(invalid)
    remove.reset()
    if (invalid) upload.reset()
    else upload.mutate(file)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <label
          htmlFor={inputId}
          className={`${buttonClasses({ variant: 'secondary' })} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand`}
        >
          <ImagePlus aria-hidden className="size-4" />
          {upload.isPending ? labels.uploading : hasImage ? labels.change : labels.upload}
          <input
            id={inputId}
            type="file"
            accept={IMAGE_TYPES}
            className="sr-only"
            disabled={isBusy}
            onChange={handleChange}
          />
        </label>
        {hasImage && (
          <ConfirmButton
            label={labels.remove}
            question={labels.removeQuestion}
            confirmLabel="Sí, quitar"
            variant="danger-ghost"
            icon={Trash2}
            isLoading={isBusy}
            onConfirm={() => {
              setFileError(null)
              upload.reset()
              remove.mutate()
            }}
          />
        )}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  )
}
