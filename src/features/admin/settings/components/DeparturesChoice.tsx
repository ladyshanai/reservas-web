import { Alert, ConfirmButton } from '../../../../shared/ui'
import type { AdminOffering } from '../../types'
import { useChangeDepartures } from '../hooks/useSettings'

export interface DeparturesChoiceProps {
  readonly offering: AdminOffering
  /** The service whose departures it uses or could use. */
  readonly shareable: AdminOffering
}

/** Parcels: on the departures of another service, or on their own. It only changes while disabled. */
export function DeparturesChoice({ offering, shareable }: DeparturesChoiceProps) {
  const change = useChangeDepartures(offering.id)
  const isShared = offering.baseOfferingId !== null
  // Nothing invites to travel with a service the company does not offer.
  const canChange = isShared || shareable.status !== 'DISABLED'

  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <p className="text-sm text-ink">
        <span className="font-medium">Salidas: </span>
        {isShared ? `viaja con «${shareable.name}».` : 'propias, con sus horarios y recorridos.'}
      </p>
      {change.isError && <Alert tone="error">{change.error.message}</Alert>}
      {canChange && offering.status !== 'DISABLED' && (
        <p className="text-sm text-ink-muted">Para cambiarlo, primero hay que deshabilitarlo.</p>
      )}
      {canChange && offering.status === 'DISABLED' && (
        <ConfirmButton
          label={isShared ? 'Usar salidas propias' : `Viajar con «${shareable.name}»`}
          question={
            isShared
              ? `¿Que «${offering.name}» tenga sus propias salidas? Después cargale los horarios.`
              : `¿Que «${offering.name}» viaje en las salidas de «${shareable.name}»? Sus horarios propios se desactivan.`
          }
          confirmLabel="Sí, cambiar"
          isLoading={change.isPending}
          onConfirm={() => change.mutate(!isShared)}
        />
      )}
    </div>
  )
}
