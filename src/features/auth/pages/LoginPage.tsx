import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { redirectTargetFrom } from '../../../shared/routing/safeRedirect'
import { Alert, Button, Card, TextField } from '../../../shared/ui'
import { useLogin } from '../hooks/useAuthMutations'
import { REGISTER_PATH } from '../paths'
import { loginSchema, type LoginFormValues } from '../schemas'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useLogin()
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
      onSuccess: () => navigate(redirectTargetFrom(location.state), { replace: true }),
      onError: (error) => applyFieldErrors(error, ['phone', 'password'], setError),
    })
  })

  return (
    <Card>
      <h1 className="mb-4 text-xl font-bold">Ingresar</h1>
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {login.isError && <Alert tone="error">{login.error.message}</Alert>}
        <TextField
          label="Teléfono"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" isLoading={login.isPending}>
          Ingresar
        </Button>
      </form>
      <p className="mt-4 text-center text-sm">
        ¿No tenés cuenta?{' '}
        <Link
          to={REGISTER_PATH}
          state={location.state}
          className="font-semibold text-brand underline"
        >
          Creá una
        </Link>
      </p>
    </Card>
  )
}
