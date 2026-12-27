import { Search } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { normalizeBookingCode } from '../../../shared/format/bookingCode'
import { Alert, Button, TextField } from '../../../shared/ui'
import { lookupSchema, type LookupFormValues } from '../schemas'

export interface LookupFormProps {
  readonly initialCode: string | null
  readonly onSubmit: (code: string) => void
  readonly isLoading: boolean
  readonly error: Error | null
}

export function LookupForm({ initialCode, onSubmit, isLoading, error }: LookupFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LookupFormValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { code: initialCode ?? '' },
  })

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(({ code }) => onSubmit(normalizeBookingCode(code) ?? code))}
      noValidate
    >
      {error && <Alert tone="error">{error.message}</Alert>}
      <TextField
        label="Código de reserva"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        hint="Te lo mostramos al reservar. Por ejemplo: 33YM ZCEX."
        error={errors.code?.message}
        {...register('code')}
      />
      <Button type="submit" variant="secondary" fullWidth icon={Search} isLoading={isLoading}>
        Buscar reserva
      </Button>
    </form>
  )
}
