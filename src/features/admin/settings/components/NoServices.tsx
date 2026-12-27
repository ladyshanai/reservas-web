import { PowerOff } from 'lucide-react'
import { ButtonLink, Card, EmptyState } from '../../../../shared/ui'
import { useIsAdmin } from '../../../auth'
import { SERVICES_PATH } from '../paths'

/** Inicio, and the settings that are about a service, when the company has every one disabled. */
export function NoServices() {
  const isAdmin = useIsAdmin()
  return (
    <Card>
      <EmptyState
        isCompact
        icon={PowerOff}
        title="No hay servicios habilitados."
        description={
          isAdmin
            ? 'Habilitá uno para cargar sus precios y horarios.'
            : 'Los habilita quien administra la empresa.'
        }
        action={isAdmin && <ButtonLink to={SERVICES_PATH}>Ver servicios</ButtonLink>}
      />
    </Card>
  )
}
