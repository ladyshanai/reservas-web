import { CalendarOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { ButtonLink, Card, EmptyState, PageContainer, Spinner } from '../../../shared/ui'
import { useCompany } from '../../company'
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
  const { data: company, isPending } = useCompany()
  if (isPending) {
    return (
      <PageContainer>
        <Spinner label="Cargando servicio…" />
      </PageContainer>
    )
  }
  // Without the company nobody knows: the page asks the API and shows its answer.
  if (!company || company.offerings.some((offering) => offering.code === code)) return children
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
