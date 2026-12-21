import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarOff, CalendarX2, Lock, Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { formatShortDate, formatWeekdayDate } from '../../../../shared/format/dates'
import { useToday } from '../../../../shared/hooks/useToday'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmButton,
  EmptyState,
  FormSection,
  SelectField,
  Spinner,
  TextField,
  useToast,
} from '../../../../shared/ui'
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

/** "lunes 05/01/2099" for one day, "Del 05/01/2099 al 09/01/2099" for a range. */
function periodLabel(period: BlockedPeriod): string {
  return period.startDate === period.endDate
    ? formatWeekdayDate(period.startDate)
    : `Del ${formatShortDate(period.startDate)} al ${formatShortDate(period.endDate)}`
}

function BlockedPeriodItem({ period }: { readonly period: BlockedPeriod }) {
  const remove = useDeleteBlockedPeriod(period.id)
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger">
          <CalendarX2 aria-hidden className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-semibold first-letter:uppercase">{periodLabel(period)}</p>
          <p className="text-sm text-ink-muted">{period.reason}</p>
          <div>
            {period.offeringName ? (
              <Badge>{period.offeringName}</Badge>
            ) : (
              <Badge tone="warning">Toda la empresa</Badge>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:items-end">
        {remove.isError && <Alert tone="error">{remove.error.message}</Alert>}
        <ConfirmButton
          label="Quitar bloqueo"
          question="¿Quitar el bloqueo? Las salidas de esos días se vuelven a generar."
          confirmLabel="Sí, quitar"
          variant="danger-ghost"
          icon={Trash2}
          isLoading={remove.isPending}
          onConfirm={() => remove.mutate(undefined)}
        />
      </div>
    </li>
  )
}

function NewBlockedPeriodForm() {
  const today = useToday()
  const offerings = useOfferings()
  const create = useCreateBlockedPeriod()
  const toast = useToast()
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
        onSuccess: (period) => {
          reset()
          toast.show({ title: 'Días bloqueados', description: periodLabel(period) })
        },
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Nuevo bloqueo"
        description="Los días bloqueados no se pueden reservar y sus salidas se dejan de generar."
      />
      {create.isError && <Alert tone="error">{create.error.message}</Alert>}
      {conflict && conflict.bookings.length > 0 && (
        <Alert tone="warning" title="Reservas activas en esas fechas">
          <AffectedBookingsList bookings={conflict.bookings} />
        </Alert>
      )}
      <FormSection title="Fechas" columns={2}>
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
          hint="Para un solo día, repetí la fecha de Desde."
          error={errors.endDate?.message}
          {...register('endDate')}
        />
      </FormSection>
      <FormSection title="Detalle" columns={2}>
        <TextField
          label="Motivo"
          placeholder="Ej.: vacaciones"
          hint="Por ejemplo: feriado, vacaciones, auto en el taller."
          maxLength={200}
          error={errors.reason?.message}
          {...register('reason')}
        />
        <SelectField
          label="¿Qué se bloquea?"
          hint="Toda la empresa frena todos los servicios."
          options={offeringOptions}
          error={errors.offeringId?.message}
          {...register('offeringId')}
        />
      </FormSection>
      <div className="flex justify-end border-t border-line pt-4">
        <Button type="submit" icon={Lock} isLoading={create.isPending}>
          Bloquear días
        </Button>
      </div>
    </form>
  )
}

export function BlockedPeriodsTab() {
  const periods = useBlockedPeriods()
  return (
    <div className="flex flex-col gap-6">
      <Card padding="lg">
        <CardHeader
          title="Días bloqueados"
          description="Feriados, vacaciones o días sin servicio que ya cargaste."
        />
        {periods.isPending && <Spinner label="Cargando bloqueos…" />}
        {periods.isError && <Alert tone="error">{periods.error.message}</Alert>}
        {periods.data?.length === 0 && (
          <EmptyState
            icon={CalendarOff}
            title="No hay días bloqueados"
            description="Cuando bloquees fechas por feriados o vacaciones, las vas a ver acá."
          />
        )}
        {periods.data && periods.data.length > 0 && (
          <ul className="flex flex-col divide-y divide-line">
            {periods.data.map((period) => (
              <BlockedPeriodItem key={period.id} period={period} />
            ))}
          </ul>
        )}
      </Card>
      <Card padding="lg">
        <NewBlockedPeriodForm />
      </Card>
    </div>
  )
}
