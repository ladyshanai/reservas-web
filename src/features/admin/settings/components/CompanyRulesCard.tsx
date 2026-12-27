import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, Card, CardHeader, TextField } from '../../../../shared/ui'
import { useUpdateBookingRules } from '../hooks/useSettings'
import { bookingRulesSchema } from '../schemas'
import type { CompanyBookingRules } from '../types'

const FIELDS = [
  {
    name: 'dailyBookingLimit',
    label: 'Reservas por día y por teléfono',
    hint: 'Entre 1 y 20. En la web también cuenta por conexión, para frenar abusos.',
  },
  {
    name: 'cancellationNoticeHours',
    label: 'Horas de anticipación para cancelar',
    hint: 'Entre 0 y 72. Con 0, el cliente cancela hasta que sale. Vos podés cancelar siempre.',
  },
  {
    name: 'paymentMinutes',
    label: 'Minutos para pagar online',
    hint: 'Entre 15 y 120. Si no paga a tiempo, el lugar se libera.',
  },
  {
    name: 'manualPaymentHours',
    label: 'Horas para pagarte a vos',
    hint: 'Entre 1 y 72. Por transferencia, en efectivo o en una reserva que cargaste vos. Nunca pasa de la hora de salida.',
  },
] as const

export function CompanyRulesCard({ rules }: { readonly rules: CompanyBookingRules }) {
  const update = useUpdateBookingRules()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CompanyBookingRules>({
    resolver: zodResolver(bookingRulesSchema),
    defaultValues: rules,
  })

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: (saved) => reset(saved),
      onError: (error) =>
        applyFieldErrors(
          error,
          FIELDS.map(({ name }) => name),
          setError,
        ),
    }),
  )

  return (
    <Card>
      <CardHeader title="Para todas las reservas" />
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {update.isError && <Alert tone="error">{update.error.message}</Alert>}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          {FIELDS.map(({ name, label, hint }) => (
            <TextField
              key={name}
              type="number"
              inputMode="numeric"
              label={label}
              hint={hint}
              error={errors[name]?.message}
              {...register(name, { valueAsNumber: true })}
            />
          ))}
        </div>
        <div className="flex justify-end">
          <Button type="submit" icon={Save} isLoading={update.isPending}>
            Guardar reglas
          </Button>
        </div>
      </form>
    </Card>
  )
}
