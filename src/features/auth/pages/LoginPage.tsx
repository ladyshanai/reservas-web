import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { ADMIN_PATH } from '../../../shared/routing/paths'
import { redirectTargetFrom } from '../../../shared/routing/safeRedirect'
import { Alert, Button, Card, PasswordField, TextField } from '../../../shared/ui'
import { useLogin } from '../hooks/useAuthMutations'
import { loginSchema, type LoginFormValues } from '../schemas'
import { hasSessionExpired } from '../session'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useLogin()
  const isSessionExpired = hasSessionExpired(useQueryClient())
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: '', password: '' },
  })

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: () => navigate(redirectTargetFrom(location.state, ADMIN_PATH), { replace: true }),
      onError: (error) => applyFieldErrors(error, ['phone', 'password'], setError),
    })
  })

  return (
    <Card className="p-6 shadow-md sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Ingresar</h1>
      <p className="mt-1 mb-6 text-sm text-ink-muted">
        Acceso al panel de la empresa. Los clientes no necesitan cuenta para reservar.
      </p>
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {isSessionExpired && !login.isError && (
          <Alert tone="warning">Tu sesión venció. Ingresá de nuevo para seguir.</Alert>
        )}
        {login.isError && <Alert tone="error">{login.error.message}</Alert>}
        <TextField
          label="Teléfono"
          type="tel"
          autoComplete="username"
          inputMode="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" isLoading={login.isPending}>
          Ingresar
        </Button>
      </form>
    </Card>
  )
}
