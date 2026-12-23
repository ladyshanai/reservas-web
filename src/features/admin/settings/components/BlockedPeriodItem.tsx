import { Trash2 } from 'lucide-react'
import { Alert, Badge, ConfirmButton } from '../../../../shared/ui'
import { periodLabel } from '../blockedPeriod'
import { useDeleteBlockedPeriod } from '../hooks/useSettings'
import type { BlockedPeriod } from '../types'

export interface BlockedPeriodItemProps {
  readonly period: BlockedPeriod
  readonly today: string
}

export function BlockedPeriodItem({ period, today }: BlockedPeriodItemProps) {
  const remove = useDeleteBlockedPeriod(period.id)
  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 @lg:flex-row @lg:items-center @lg:justify-between">
      <div className="flex min-w-0 flex-col items-start gap-1">
        <p className="text-sm font-semibold first-letter:uppercase">{periodLabel(period)}</p>
        <p className="text-sm break-words text-ink-muted">{period.reason}</p>
        <div className="flex flex-wrap gap-1.5">
          {period.startDate <= today && <Badge tone="danger">En curso</Badge>}
          {period.offeringName ? (
            <Badge>{`Solo ${period.offeringName}`}</Badge>
          ) : (
            <Badge tone="warning">Toda la empresa</Badge>
          )}
        </div>
      </div>
      <div className="flex flex-col items-start gap-2 @lg:items-end">
        {remove.isError && <Alert tone="error">{remove.error.message}</Alert>}
        <ConfirmButton
          label="Quitar bloqueo"
          question="¿Quitar el bloqueo? Las salidas de esos días vuelven a estar disponibles, también las que cancelaste. Las reservas canceladas no se recuperan."
          confirmLabel="Sí, quitar"
          variant="danger-ghost"
          icon={Trash2}
          className="max-sm:-ml-4 max-sm:w-auto"
          isLoading={remove.isPending}
          onConfirm={() => remove.mutate(undefined)}
        />
      </div>
    </li>
  )
}
