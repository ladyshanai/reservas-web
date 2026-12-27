import { PowerOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Alert, ButtonLink, Card, EmptyState, Spinner } from '../../../shared/ui'
import { useIsAdmin } from '../../auth'
import { SERVICES, type ServiceCode } from '../../services'
import { isOperational, useAdminOfferings } from '../hooks/useAdminOfferings'
import { SERVICES_PATH } from '../settings/paths'

export interface ServiceSectionProps {
  readonly code: ServiceCode
  /** The page of the section. */
  readonly children: ReactNode
}

/** Section of a service: only if the company has it on, and saying so while it is closing. */
export function ServiceSection({ code, children }: ServiceSectionProps) {
  const isAdmin = useIsAdmin()
  const { data, isPending } = useAdminOfferings()
  if (isPending) return <Spinner label="Cargando sección…" />
  // Not loaded: the page asks the API and shows its answer.
  if (!data) return children

  const offering = data.find((candidate) => candidate.code === code)
  if (!offering || !isOperational(offering)) {
    return (
      <Card>
        <h1 className="sr-only">{SERVICES[code].panelLabel}</h1>
        <EmptyState
          icon={PowerOff}
          title="Este servicio está deshabilitado"
          description="Sus precios, sus horarios y sus reservas anteriores siguen guardados."
          action={isAdmin && <ButtonLink to={SERVICES_PATH}>Ver servicios</ButtonLink>}
        />
      </Card>
    )
  }
  return (
    <>
      {offering.status === 'CLOSING' && (
        <Alert tone="warning" title="Servicio en cierre">
          No recibe reservas nuevas.
          {isAdmin && (
            <>
              {' '}
              Cuando termines las que quedan, deshabilitalo en{' '}
              <Link to={SERVICES_PATH} className="focus-ring rounded font-semibold underline">
                Servicios
              </Link>
              .
            </>
          )}
        </Alert>
      )}
      {children}
    </>
  )
}
