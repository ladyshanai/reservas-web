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

export interface NewScheduleFormProps {
  readonly offeringId: number
  readonly hasFixedTime: boolean
}

export function NewScheduleForm({ offeringId, hasFixedTime }: NewScheduleFormProps) {
  const create = useCreateSchedule(offeringId, hasFixedTime)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<NewScheduleFormValues>({
    resolver: zodResolver(newScheduleSchema(hasFixedTime)),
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
    <form onSubmit={onSubmit} noValidate>
      <CardHeader
        title={hasFixedTime ? 'Nuevo horario' : 'Habilitar un día'}
        description={
          hasFixedTime
            ? 'Al agregarlo se generan sus salidas de los próximos días.'
            : 'Ese día se va a poder reservar. La hora la elige el cliente en cada viaje.'
        }
      />
      <div className="flex flex-col gap-4">
        {create.isError && <Alert tone="error">{create.error.message}</Alert>}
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
            hasFixedTime={hasFixedTime}
            errors={errors}
          />
        </FormSection>
        <div className="flex justify-end">
          <Button type="submit" icon={Plus} isLoading={create.isPending}>
            {hasFixedTime ? 'Agregar horario' : 'Habilitar día'}
          </Button>
        </div>
      </div>
    </form>
  )
}
