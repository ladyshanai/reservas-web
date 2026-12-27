import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, PasswordField } from '../../../../shared/ui'
import { passwordSchema, type PasswordFormValues } from '../passwordSchema'

export interface PasswordFormProps {
  readonly submitLabel: string
  readonly variant?: 'primary' | 'danger'
  readonly mutation: {
    readonly isPending: boolean
    readonly error: Error | null
  }
  readonly onSubmit: (currentPassword: string, onError: (error: Error) => void) => void
}

/** Asks for the password of who does it. */
export function PasswordForm({ submitLabel, variant, mutation, onSubmit }: PasswordFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '' },
  })
  const error = errors.currentPassword?.message
  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(({ currentPassword }) =>
        onSubmit(currentPassword, (failure) =>
          applyFieldErrors(failure, ['currentPassword'], setError),
        ),
      )}
    >
      {mutation.error && !error && <Alert tone="error">{mutation.error.message}</Alert>}
      <PasswordField
        label="Tu contraseña"
        autoComplete="current-password"
        error={error}
        {...register('currentPassword')}
      />
      <Button type="submit" variant={variant} fullWidth isLoading={mutation.isPending}>
        {submitLabel}
      </Button>
    </form>
  )
}
