import { Card, CardHeader } from '../../../../shared/ui'
import { CompanyLogo } from '../../../company'
import { useRemoveLogo, useUploadLogo } from '../hooks/useSettings'
import { LOGO_LIMIT } from '../imageRules'
import type { CompanyProfile } from '../types'
import { ImageUpload } from './ImageUpload'

const LABELS = {
  upload: 'Subir logo',
  change: 'Cambiar logo',
  uploading: 'Subiendo logo…',
  remove: 'Quitar logo',
  removeQuestion: '¿Quitar el logo? Se van a ver las iniciales de tu empresa.',
}

/** Without a logo, the initials of the company are shown. */
export function LogoCard({ profile }: { readonly profile: CompanyProfile }) {
  const upload = useUploadLogo()
  const remove = useRemoveLogo()
  return (
    <Card>
      <CardHeader
        title="Logo"
        description="JPG o PNG, hasta 2 MB. Mejor si es cuadrado y con fondo transparente."
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <CompanyLogo company={profile} size="lg" />
        <ImageUpload
          limit={LOGO_LIMIT}
          hasImage={profile.logoUrl !== null}
          upload={upload}
          remove={remove}
          labels={LABELS}
        />
      </div>
    </Card>
  )
}
