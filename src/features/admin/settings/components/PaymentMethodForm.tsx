import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { PaymentMethod } from '../../../../shared/booking/paymentMethods'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import {
  Alert,
  Button,
  CheckboxField,
  PasswordField,
  TextAreaField,
  TextField,
} from '../../../../shared/ui'
import { useUpdatePaymentMethod } from '../hooks/usePaymentMethods'
import {
  changesDetails,
  hasField,
  paymentMethodSchema,
  toFormValues,
  toRequest,
  type PaymentMethodFormValues,
} from '../paymentMethodForm'
import type { PaymentMethodSettings } from '../types'

const INSTRUCTIONS_HINTS: Partial<Record<PaymentMethod, string>> = {
  TRANSFER: 'Opcional. Por ejemplo: «Mandanos el comprobante por WhatsApp».',
  CASH: 'Opcional. Por ejemplo, la dirección y el horario para pagar.',
}

const SERVER_FIELDS = ['holder', 'alias', 'account', 'instructions', 'currentPassword'] as const

/** Whether the web offers a method, and what customers read of it. */
export function PaymentMethodForm({ settings }: { readonly settings: PaymentMethodSettings }) {
  const { method } = settings
  const update = useUpdatePaymentMethod(method)
  const schema = useMemo(() => paymentMethodSchema(settings), [settings])
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors },
  } = useForm<PaymentMethodFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(settings),
  })
  const needsPassword = changesDetails(settings, useWatch({ control }))

  const onSubmit = handleSubmit((values) =>
    update.mutate(toRequest(settings, values), {
      onSuccess: (saved) => reset(toFormValues(saved)),
      onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
    }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {update.isError && <Alert tone="error">{update.error.message}</Alert>}
      <CheckboxField label="Ofrecer en la web" {...register('enabled')} />
      {hasField(method, 'holder') && (
        <TextField
          label="Titular de la cuenta"
          maxLength={120}
          autoComplete="off"
          error={errors.holder?.message}
          {...register('holder')}
        />
      )}
      {hasField(method, 'alias') && (
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField
            label="Alias"
            maxLength={20}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            error={errors.alias?.message}
            {...register('alias')}
          />
          <TextField
            label="CBU o CVU"
            inputMode="numeric"
            autoComplete="off"
            hint="22 números. Alcanza con el alias o con este número."
            error={errors.account?.message}
            {...register('account')}
          />
        </div>
      )}
      {hasField(method, 'instructions') && (
        <TextAreaField
          label="Indicaciones para el cliente"
          maxLength={300}
          hint={INSTRUCTIONS_HINTS[method]}
          error={errors.instructions?.message}
          {...register('instructions')}
        />
      )}
      {needsPassword && (
        <PasswordField
          label="Tu contraseña"
          autoComplete="current-password"
          hint="La pedimos porque estos datos dicen a dónde va el dinero de tus clientes."
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
      )}
      <div className="flex justify-end">
        <Button type="submit" icon={Save} isLoading={update.isPending}>
          Guardar
        </Button>
      </div>
    </form>
  )
}
