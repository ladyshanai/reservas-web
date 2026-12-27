import { X } from 'lucide-react'
import { useObjectUrl } from '../../../shared/hooks/useObjectUrl'
import { Card, CardHeader } from '../../../shared/ui'
import { MAX_PHOTOS_PER_PARCEL } from '../photoRules'
import { AddPhotosButton } from './AddPhotosButton'

export interface PhotoPickerProps {
  readonly photos: readonly File[]
  readonly onChange: (photos: readonly File[]) => void
}

/** Photos chosen before asking for the quote. They stay in the page until the parcel exists. */
export function PhotoPicker({ photos, onChange }: PhotoPickerProps) {
  const remaining = MAX_PHOTOS_PER_PARCEL - photos.length
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader
        title="Fotos (opcional)"
        description="Ayudan a cotizar mejor. Solo las ve la empresa."
      />
      {photos.length > 0 && (
        <ul aria-label="Fotos elegidas" className="flex flex-wrap gap-3">
          {photos.map((photo, index) => (
            <PhotoPreview
              // The same file may be chosen twice.
              key={`${index}-${photo.name}-${photo.lastModified}`}
              photo={photo}
              number={index + 1}
              onRemove={() => onChange(photos.filter((_, other) => other !== index))}
            />
          ))}
        </ul>
      )}
      {remaining > 0 && (
        <AddPhotosButton remaining={remaining} onAdd={(added) => onChange([...photos, ...added])} />
      )}
    </Card>
  )
}

function PhotoPreview({
  photo,
  number,
  onRemove,
}: {
  readonly photo: File
  readonly number: number
  readonly onRemove: () => void
}) {
  const url = useObjectUrl(photo)
  return (
    <li className="relative size-24 overflow-hidden rounded-lg border border-line bg-surface-muted">
      {url && <img src={url} alt={`Foto ${number}`} className="size-full object-cover" />}
      <button
        type="button"
        aria-label={`Quitar foto ${number}`}
        className="focus-ring absolute top-0 right-0 flex size-11 items-center justify-center rounded-lg"
        onClick={onRemove}
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-ink text-surface">
          <X aria-hidden className="size-4" />
        </span>
      </button>
    </li>
  )
}
