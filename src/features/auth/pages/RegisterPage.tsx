import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { redirectTargetFrom } from '../../../shared/routing/safeRedirect'
import { Alert, Button, Card, TextField } from '../../../shared/ui'
import { useRegister } from '../hooks/useAuthMutations'
import { LOGIN_PATH } from '../paths'
import { registerSchema, type RegisterFormValues } from '../schemas'

const SERVER_FIELDS = ['name', 'phone', 'email', 'password'] as const

export function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const registerUser = useRegister()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', phone: '', email: '', password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(({ name, phone, email, password }) => {
    registerUser.mutate(
      { name, phone, password, email: email || undefined },
      {
        onSuccess: () => navigate(redirectTargetFrom(location.state), { replace: true }),
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    )
  })

  return (
    <Card>
      <h1 className="text-xl font-bold">Crear cuenta</h1>
      <p className="mb-4 text-sm text-slate-600">Con tu cuenta reservás y seguís tus pedidos.</p>
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {registerUser.isError && <Alert tone="error">{registerUser.error.message}</Alert>}
        <TextField
          label="Nombre y apellido"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Teléfono"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          error={errors.phone?.message}
          {...register('phone')}
        />
        <TextField
          label="Email (opcional)"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint="Entre 8 y 72 caracteres."
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Repetir contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" isLoading={registerUser.isPending}>
          Crear cuenta
        </Button>
      </form>
      <p className="mt-4 text-center text-sm">
        ¿Ya tenés cuenta?{' '}
        <Link to={LOGIN_PATH} state={location.state} className="font-semibold text-brand underline">
          Ingresá
        </Link>
      </p>
    </Card>
  )
}
