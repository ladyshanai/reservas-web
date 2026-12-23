import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { Alert, Button, Modal, PasswordField, useToast } from '../../../shared/ui'
import { useChangePassword } from '../hooks/useAuthMutations'
import {
  changePasswordSchema,
  NEW_PASSWORD_MIN_LENGTH,
  type ChangePasswordFormValues,
} from '../schemas'

export function ChangePasswordDialog({ onClose }: { readonly onClose: () => void }) {
  return (
    <Modal
      isOpen
      title="Cambiar contraseña"
      description="Si ingresaste en otros dispositivos, esas sesiones se cierran."
      onClose={onClose}
    >
      <ChangePasswordForm onDone={onClose} />
    </Modal>
  )
}

function ChangePasswordForm({ onDone }: { readonly onDone: () => void }) {
  const change = useChangePassword()
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', repeatedPassword: '' },
  })
  const hasFieldError = Boolean(errors.currentPassword ?? errors.newPassword)

  const onSubmit = handleSubmit(({ currentPassword, newPassword }) =>
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          onDone()
          toast.show({
            title: 'Contraseña cambiada',
            description: 'Usá la nueva la próxima vez que ingreses.',
          })
        },
        onError: (error) => applyFieldErrors(error, ['currentPassword', 'newPassword'], setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {change.isError && !hasFieldError && <Alert tone="error">{change.error.message}</Alert>}
      <PasswordField
        label="Contraseña actual"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordField
        label="Contraseña nueva"
        autoComplete="new-password"
        hint={`Al menos ${NEW_PASSWORD_MIN_LENGTH} caracteres. Podés usar una frase.`}
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <PasswordField
        label="Repetir contraseña nueva"
        autoComplete="new-password"
        error={errors.repeatedPassword?.message}
        {...register('repeatedPassword')}
      />
      <Button type="submit" fullWidth isLoading={change.isPending}>
        Cambiar contraseña
      </Button>
    </form>
  )
}
