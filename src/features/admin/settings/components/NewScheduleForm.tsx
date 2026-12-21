import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, CardHeader, FormSection, SelectField } from '../../../../shared/ui'
import { useCreateSchedule } from '../hooks/useSettings'
import { DAY_LABELS, DAYS } from '../../../../shared/format/weekdays'
import { newScheduleSchema, toScheduleValues, type NewScheduleFormValues } from '../schemas'
import type { DayOfWeek } from '../types'
import { ScheduleFields } from './ScheduleFields'

const DAY_OPTIONS = [
  { value: '', label: 'Elegí el día' },
  ...DAYS.map((day) => ({ value: String(day), label: DAY_LABELS[day] })),
]

export function NewScheduleForm({ offeringId }: { readonly offeringId: number }) {
  const create = useCreateSchedule(offeringId)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<NewScheduleFormValues>({
    resolver: zodResolver(newScheduleSchema),
    defaultValues: { dayOfWeek: '', departureTime: '', route: '', capacity: '' },
  })

  const onSubmit = handleSubmit(({ dayOfWeek, ...values }) =>
    create.mutate(
      { dayOfWeek: Number(dayOfWeek) as DayOfWeek, ...toScheduleValues(values) },
      {
        onSuccess: () => reset(),
        onError: (error) =>
          applyFieldErrors(error, ['dayOfWeek', 'departureTime', 'route', 'capacity'], setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Nuevo horario"
        description="Al agregarlo se generan sus salidas de los próximos días."
      />
      {create.isError && <Alert tone="error">{create.error.message}</Alert>}
      {create.isSuccess && (
        <Alert tone="success">Horario agregado. Sus salidas ya se generaron.</Alert>
      )}
      <FormSection columns={2}>
        <SelectField
          label="Día"
          options={DAY_OPTIONS}
          error={errors.dayOfWeek?.message}
          {...register('dayOfWeek')}
        />
        <ScheduleFields
          fields={{
            departureTime: register('departureTime'),
            route: register('route'),
            capacity: register('capacity'),
          }}
          errors={errors}
        />
      </FormSection>
      <div className="flex justify-end border-t border-line pt-4">
        <Button type="submit" icon={Plus} isLoading={create.isPending}>
          Agregar horario
        </Button>
      </div>
    </form>
  )
}
