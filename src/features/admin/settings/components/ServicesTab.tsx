import { Power } from 'lucide-react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmButton,
  EmptyState,
  Spinner,
  type BadgeTone,
} from '../../../../shared/ui'
import { useAdminOfferings } from '../../hooks/useAdminOfferings'
import type { AdminOffering, OfferingStatus } from '../../types'
import { useChangeOfferingStatus } from '../hooks/useSettings'
import { DeparturesChoice } from './DeparturesChoice'
import { ServiceDescription } from './ServiceDescription'
import { blockingService, cancelledAndPaidText, pendingText } from '../offeringStatus'

const STATUS: Record<
  OfferingStatus,
  { readonly label: string; readonly tone: BadgeTone; readonly description: string }
> = {
  ENABLED: {
    label: 'Habilitado',
    tone: 'success',
    description: 'Se ve en la web y recibe reservas.',
  },
  CLOSING: {
    label: 'En cierre',
    tone: 'warning',
    description: 'No recibe reservas nuevas. Las que ya tiene siguen su curso.',
  },
  DISABLED: {
    label: 'Deshabilitado',
    tone: 'neutral',
    description: 'No aparece en la web ni en el panel. Todo lo cargado sigue guardado.',
  },
}

/** "Servicios": which ones the company offers. */
export function ServicesTab() {
  const offerings = useAdminOfferings()
  return (
    <div className="flex flex-col gap-4">
      <CardHeader
        title="Servicios de tu empresa"
        description="Elegí qué ofrecés. Para dejar de ofrecer uno, primero se pone en cierre y se terminan sus reservas."
      />
      {offerings.isPending && <Spinner label="Cargando servicios…" />}
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data?.length === 0 && (
        <EmptyState isCompact icon={Power} title="Tu empresa no tiene servicios cargados." />
      )}
      {offerings.data && offerings.data.length > 0 && (
        <ul className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {offerings.data.map((offering) => (
            <li key={offering.id}>
              <ServiceCard offering={offering} all={offerings.data} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ServiceCard({
  offering,
  all,
}: {
  readonly offering: AdminOffering
  readonly all: readonly AdminOffering[]
}) {
  const change = useChangeOfferingStatus(offering.id)
  const { label, tone, description } = STATUS[offering.status]
  const pending = pendingText(offering)
  const blocking = blockingService(offering, all)
  const shareable = all.find(({ id }) => id === offering.shareableOfferingId)
  const titleId = `service-${offering.id}`

  return (
    <Card role="region" aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <h3 id={titleId} className="font-semibold text-ink">
          {offering.name}
        </h3>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <p className="text-sm text-ink-muted">{description}</p>
      {offering.status !== 'DISABLED' && (
        <p className="text-sm text-ink">
          {pending ? `Falta terminar: ${pending}.` : 'No tiene nada pendiente.'}
        </p>
      )}
      {offering.status === 'CLOSING' && offering.cancelledAndPaid > 0 && (
        <p className="text-sm text-warning-ink">{cancelledAndPaidText(offering)}</p>
      )}
      {blocking && <p className="text-sm text-ink">{blocking}</p>}
      {change.isError && <Alert tone="error">{change.error.message}</Alert>}
      {!blocking && (
        <div className="flex flex-col gap-2">
          {offering.status === 'ENABLED' && (
            <ConfirmButton
              label="Poner en cierre"
              question={closingQuestion(offering)}
              confirmLabel="Sí, poner en cierre"
              isLoading={change.isPending}
              onConfirm={() => change.mutate('CLOSING')}
            />
          )}
          {offering.status === 'CLOSING' && !pending && (
            <ConfirmButton
              label="Deshabilitar"
              question={disablingQuestion(offering)}
              confirmLabel="Sí, deshabilitar"
              variant="danger-ghost"
              isLoading={change.isPending}
              onConfirm={() => change.mutate('DISABLED')}
            />
          )}
          {offering.status !== 'ENABLED' && (
            <Button
              variant="secondary"
              icon={Power}
              isLoading={change.isPending}
              onClick={() => change.mutate('ENABLED')}
            >
              {offering.status === 'CLOSING' ? 'Volver a habilitar' : 'Habilitar'}
            </Button>
          )}
        </div>
      )}
      <ServiceDescription offering={offering} />
      {shareable && <DeparturesChoice offering={offering} shareable={shareable} />}
    </Card>
  )
}

function closingQuestion({ name }: AdminOffering): string {
  return `¿Poner «${name}» en cierre? La web deja de mostrarlo y no entran reservas nuevas, tampoco desde el panel.`
}

function disablingQuestion(offering: AdminOffering): string {
  const question = `¿Deshabilitar «${offering.name}»? Su sección desaparece del panel.`
  return offering.cancelledAndPaid > 0 ? `${cancelledAndPaidText(offering)} ${question}` : question
}
