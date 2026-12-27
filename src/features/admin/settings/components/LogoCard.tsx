import { ImagePlus, Trash2 } from 'lucide-react'
import { useId, useState, type ChangeEvent } from 'react'
import { Alert, buttonClasses, Card, CardHeader, ConfirmButton } from '../../../../shared/ui'
import { CompanyLogo } from '../../../company'
import { useRemoveLogo, useUploadLogo } from '../hooks/useSettings'
import { LOGO_TYPES, logoError } from '../logoRules'
import type { CompanyProfile } from '../types'

/** The logo is saved as soon as it is chosen. Without one, the initials of the company are shown. */
export function LogoCard({ profile }: { readonly profile: CompanyProfile }) {
  const inputId = useId()
  const upload = useUploadLogo()
  const remove = useRemoveLogo()
  const [fileError, setFileError] = useState<string | null>(null)
  const isBusy = upload.isPending || remove.isPending
  const error = fileError ?? upload.error?.message ?? remove.error?.message

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Allows choosing the same file again after an error.
    event.target.value = ''
    if (!file) return
    const invalid = logoError(file)
    setFileError(invalid)
    remove.reset()
    if (invalid) upload.reset()
    else upload.mutate(file)
  }

  return (
    <Card>
      <CardHeader
        title="Logo"
        description="JPG o PNG, hasta 2 MB. Mejor si es cuadrado y con fondo transparente."
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <CompanyLogo company={profile} size="lg" />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <label
            htmlFor={inputId}
            className={`${buttonClasses({ variant: 'secondary' })} cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand`}
          >
            <ImagePlus aria-hidden className="size-4" />
            {uploadLabel(upload.isPending, profile.logoUrl !== null)}
            <input
              id={inputId}
              type="file"
              accept={LOGO_TYPES}
              className="sr-only"
              disabled={isBusy}
              onChange={handleChange}
            />
          </label>
          {profile.logoUrl && (
            <ConfirmButton
              label="Quitar logo"
              question="¿Quitar el logo? Se van a ver las iniciales de tu empresa."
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
      </div>
      {error && (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
    </Card>
  )
}

function uploadLabel(isUploading: boolean, hasLogo: boolean): string {
  if (isUploading) return 'Subiendo logo…'
  return hasLogo ? 'Cambiar logo' : 'Subir logo'
}
