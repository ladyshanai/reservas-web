import { Search } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { BookingAccess } from '../../../shared/booking/types'
import { normalizeBookingCode } from '../../../shared/format/bookingCode'
import { PhoneField } from '../../../shared/forms/PhoneField'
import { Alert, Button, TextField } from '../../../shared/ui'
import { lookupSchema, type LookupFormValues } from '../schemas'

export interface LookupFormProps {
  readonly initial: BookingAccess | null
  readonly onSubmit: (access: BookingAccess) => void
  readonly isLoading: boolean
  readonly error: Error | null
}

/** Code + phone: both are needed, so a code alone (e.g. seen on a screen) is not enough. */
export function LookupForm({ initial, onSubmit, isLoading, error }: LookupFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LookupFormValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { code: initial?.code ?? '', phone: initial?.phone ?? '' },
  })

  const submit = handleSubmit(({ code, phone }) =>
    onSubmit({ code: normalizeBookingCode(code) ?? code, phone: phone.trim() }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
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
      <PhoneField
        hint="El mismo que dejaste al reservar."
        error={errors.phone?.message}
        {...register('phone')}
      />
      <Button type="submit" size="lg" fullWidth icon={Search} isLoading={isLoading}>
        Buscar reserva
      </Button>
    </form>
  )
}
