import { zodResolver } from '@hookform/resolvers/zod'
import { Lock } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { isIsoDate } from '../../../../shared/format/dates'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, CardHeader, DateField, SelectField, TextField } from '../../../../shared/ui'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { useOperationalOfferings } from '../../hooks/useAdminOfferings'
import { conflictDetails } from '../conflictDetails'
import { useCreateBlockedPeriod } from '../hooks/useSettings'
import { blockedPeriodSchema, type BlockedPeriodValues } from '../schemas'
import type { NewBlockedPeriod } from '../types'
import { ConfirmBlockDialog } from './ConfirmBlockDialog'

const WHOLE_COMPANY = ''
const SERVER_FIELDS = ['startDate', 'endDate', 'reason', 'offeringId'] as const

export function NewBlockedPeriodForm() {
  const today = useToday()
  const offerings = useOperationalOfferings()
  const create = useCreateBlockedPeriod()
  /** Valid values waiting for the confirmation. */
  const [draft, setDraft] = useState<NewBlockedPeriod | null>(null)
  const schema = useMemo(() => blockedPeriodSchema(today), [today])
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    setValue,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<BlockedPeriodValues>({
    resolver: zodResolver(schema),
    defaultValues: { startDate: '', endDate: '', reason: '', offeringId: WHOLE_COMPANY },
  })
  /** Last end set by the start: while nobody changes it, it keeps following the start. */
  const followedEnd = useRef('')
  const followStart = (startDate: string) => {
    const endDate = getValues('endDate')
    if (!isIsoDate(startDate) || (endDate !== '' && endDate !== followedEnd.current)) return
    followedEnd.current = startDate
    setValue('endDate', startDate, { shouldValidate: isSubmitted })
  }
  const conflict = conflictDetails(create.error)
  const offeringOptions = [
    { value: WHOLE_COMPANY, label: 'Toda la empresa' },
    ...(offerings.data ?? []).map((offering) => ({
      value: String(offering.id),
      label: `Solo ${offering.name}`,
    })),
  ]
  const draftOffering = offerings.data?.find((offering) => offering.id === draft?.offeringId)

  const onSubmit = handleSubmit(({ offeringId, ...values }) => {
    create.reset()
    setDraft({ ...values, offeringId: offeringId ? Number(offeringId) : undefined })
  })

  const onConfirm = () => {
    if (!draft) return
    create.mutate(draft, {
      onSuccess: () => reset(),
      onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      // The result shows behind the dialog: a toast, or the error on the form.
      onSettled: () => setDraft(null),
    })
  }

  return (
    <>
      <form onSubmit={onSubmit} noValidate>
        <CardHeader
          title="Nuevo bloqueo"
          description="Esos días no se puede reservar y no hay salidas."
        />
        <div className="flex flex-col gap-4">
          {create.isError && <Alert tone="error">{create.error.message}</Alert>}
          {conflict && conflict.bookings.length > 0 && (
            <Alert tone="warning" title="Reservas activas en esas fechas">
              <AffectedBookingsList bookings={conflict.bookings} />
            </Alert>
          )}
          <div className="@container">
            <div className="grid items-start gap-4 @min-[21rem]:grid-cols-2 @min-[21rem]:gap-3">
              <Controller
                control={control}
                name="startDate"
                render={({ field }) => (
                  <DateField
                    {...field}
                    onChange={(value) => {
                      field.onChange(value)
                      followStart(value)
                    }}
                    label="Desde"
                    min={today}
                    error={errors.startDate?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="endDate"
                render={({ field }) => (
                  <DateField
                    {...field}
                    label="Hasta"
                    min={today}
                    hint="Para un solo día, dejá la misma fecha."
                    error={errors.endDate?.message}
                  />
                )}
              />
            </div>
          </div>
          <TextField
            label="Motivo"
            placeholder="Ej.: feriado, vacaciones"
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
          <div className="flex justify-end">
            <Button type="submit" icon={Lock}>
              Bloquear días
            </Button>
          </div>
        </div>
      </form>
      <ConfirmBlockDialog
        period={draft}
        offeringName={draftOffering?.name ?? null}
        isLoading={create.isPending}
        onConfirm={onConfirm}
        onClose={() => setDraft(null)}
      />
    </>
  )
}
