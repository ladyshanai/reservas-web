import { CalendarOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { ButtonLink, Card, EmptyState, PageContainer, Spinner } from '../../../shared/ui'
import { CompanyUnavailable, useCompany } from '../../company'
import type { ServiceCode } from '../services'

export interface BookableServiceProps {
  readonly code: ServiceCode
  /** The page that books it. */
  readonly children: ReactNode
}

/**
 * Booking page of a service, only if the company is offering it: someone may arrive with an old
 * link. It saves them the form; what decides is the API, which answers 404.
 */
export function BookableService({ code, children }: BookableServiceProps) {
  const { data: company, isPending, refetch } = useCompany()
  if (isPending) {
    return (
      <PageContainer>
        <Spinner label="Cargando servicio…" />
      </PageContainer>
    )
  }
  // Not the page: it asks for the company again, which would come back here to load it, without end.
  if (!company) return <CompanyUnavailable onRetry={() => void refetch()} />
  if (company.offerings.some((offering) => offering.code === code)) return children
  return (
    <PageContainer>
      <Card padding="lg">
        <h1 className="sr-only">Servicio no disponible</h1>
        <EmptyState
          icon={CalendarOff}
          title="Este servicio no está disponible"
          description="Mirá los otros servicios que podés reservar."
          action={<ButtonLink to="/">Ver servicios</ButtonLink>}
        />
      </Card>
    </PageContainer>
  )
}
