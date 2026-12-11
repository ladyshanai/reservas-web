import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatLongDate } from '../../../../shared/format/dates'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, Card, ConfirmButton, SelectField, TextField } from '../../../../shared/ui'
import { useOfferings } from '../../../catalog'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { conflictDetails } from '../conflictDetails'
import {
  useBlockedPeriods,
  useCreateBlockedPeriod,
  useDeleteBlockedPeriod,
} from '../hooks/useSettings'
import { blockedPeriodSchema, type BlockedPeriodValues } from '../schemas'
import type { BlockedPeriod } from '../types'

const WHOLE_COMPANY = ''
const SERVER_FIELDS = ['startDate', 'endDate', 'reason', 'offeringId'] as const

function periodLabel(period: BlockedPeriod): string {
  return period.startDate === period.endDate
    ? formatLongDate(period.startDate)
    : `del ${formatLongDate(period.startDate)} al ${formatLongDate(period.endDate)}`
}

function BlockedPeriodItem({ period }: { readonly period: BlockedPeriod }) {
  const remove = useDeleteBlockedPeriod(period.id)
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3">
      <p className="font-semibold first-letter:uppercase">{periodLabel(period)}</p>
      <p className="text-slate-600">
        {period.offeringName ?? 'Toda la empresa'} · {period.reason}
      </p>
      {remove.isError && <Alert tone="error">{remove.error.message}</Alert>}
      <ConfirmButton
        label="Quitar bloqueo"
        question="¿Quitar el bloqueo? Las salidas de esos días se vuelven a generar."
        confirmLabel="Sí, quitar"
        isLoading={remove.isPending}
        onConfirm={() => remove.mutate(undefined)}
      />
    </li>
  )
}

function NewBlockedPeriodForm() {
  const today = useToday()
  const offerings = useOfferings()
  const create = useCreateBlockedPeriod()
  const schema = useMemo(() => blockedPeriodSchema(today), [today])
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<BlockedPeriodValues>({
    resolver: zodResolver(schema),
    defaultValues: { startDate: '', endDate: '', reason: '', offeringId: WHOLE_COMPANY },
  })
  const conflict = conflictDetails(create.error)
  const offeringOptions = [
    { value: WHOLE_COMPANY, label: 'Toda la empresa' },
    ...(offerings.data ?? []).map((offering) => ({
      value: String(offering.id),
      label: `Solo ${offering.name}`,
    })),
  ]

  const onSubmit = handleSubmit(({ offeringId, ...values }) =>
    create.mutate(
      { ...values, offeringId: offeringId ? Number(offeringId) : undefined },
      {
        onSuccess: () => reset(),
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
      <h2 className="text-lg font-bold">Bloquear días</h2>
      {create.isError && <Alert tone="error">{create.error.message}</Alert>}
      {conflict && conflict.bookings.length > 0 && (
        <Alert tone="info">
          <p className="font-semibold">Reservas activas en esas fechas:</p>
          <AffectedBookingsList bookings={conflict.bookings} />
        </Alert>
      )}
      <TextField
        label="Desde"
        type="date"
        min={today}
        error={errors.startDate?.message}
        {...register('startDate')}
      />
      <TextField
        label="Hasta"
        type="date"
        min={today}
        error={errors.endDate?.message}
        {...register('endDate')}
      />
      <TextField
        label="Motivo"
        hint="Por ejemplo: feriado, vacaciones, auto en el taller."
        maxLength={200}
        error={errors.reason?.message}
        {...register('reason')}
      />
      <SelectField
        label="¿Qué se bloquea?"
        options={offeringOptions}
        error={errors.offeringId?.message}
        {...register('offeringId')}
      />
      <Button type="submit" isLoading={create.isPending}>
        Bloquear
      </Button>
    </form>
  )
}

export function BlockedPeriodsTab() {
  const periods = useBlockedPeriods()
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="mb-2 text-lg font-bold">Días bloqueados</h2>
        {periods.isPending && <p className="text-slate-600">Cargando bloqueos…</p>}
        {periods.isError && <Alert tone="error">{periods.error.message}</Alert>}
        {periods.data?.length === 0 && <p className="text-slate-600">No hay días bloqueados.</p>}
        <ul className="flex flex-col gap-2">
          {periods.data?.map((period) => (
            <BlockedPeriodItem key={period.id} period={period} />
          ))}
        </ul>
      </Card>
      <Card>
        <NewBlockedPeriodForm />
      </Card>
    </div>
  )
}
