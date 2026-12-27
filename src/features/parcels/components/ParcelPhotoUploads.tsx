import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { Button } from '../../../shared/ui'
import { useParcelPhotoUploads, type PhotoUpload } from '../hooks/useParcelPhotos'

const STATUS: Record<PhotoUpload['status'], { icon: typeof CircleCheck; className: string }> = {
  UPLOADING: { icon: LoaderCircle, className: 'animate-spin text-ink-muted' },
  DONE: { icon: CircleCheck, className: 'text-success' },
  FAILED: { icon: CircleAlert, className: 'text-danger' },
}

function summary(uploads: readonly PhotoUpload[]): string {
  if (uploads.some(({ status }) => status === 'UPLOADING')) {
    return 'Subiendo las fotos. No cierres esta página todavía.'
  }
  const failed = uploads.filter(({ status }) => status === 'FAILED').length
  if (failed === 0)
    return uploads.length === 1 ? 'La foto ya está subida.' : 'Las fotos ya están subidas.'
  return `${failed === 1 ? '1 foto no se pudo subir' : `${failed} fotos no se pudieron subir`}. Tu pedido ya está hecho.`
}

/** Photos of a parcel just asked for, each with its result. Nothing when none was chosen. */
export function ParcelPhotoUploads({ code }: { readonly code: string }) {
  const uploads = useParcelPhotoUploads(code)
  if (uploads.length === 0) return null
  return (
    <section
      aria-label="Fotos del paquete"
      className="flex flex-col gap-3 rounded-lg border border-line p-4"
    >
      <p role="status" className="font-medium text-ink">
        {summary(uploads)}
      </p>
      <ul className="flex flex-col gap-2">
        {uploads.map(({ id, name, status, error, retry }) => {
          const { icon: Icon, className } = STATUS[status]
          return (
            <li key={id} className="flex items-center gap-3 text-sm">
              <Icon aria-hidden className={`size-5 shrink-0 ${className}`} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-ink">{name}</span>
                {error && <span className="text-danger">{error}</span>}
              </span>
              {status === 'FAILED' && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="!w-auto"
                  aria-label={`Reintentar ${name}`}
                  onClick={retry}
                >
                  Reintentar
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
