import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  PasswordField,
  Spinner,
  useToast,
} from '../../../shared/ui'
import { getLinkOwner } from '../api/authApi'
import { useChoosePassword } from '../hooks/useAuthMutations'
import { LOGIN_PATH } from '../paths'
import {
  choosePasswordSchema,
  NEW_PASSWORD_MIN_LENGTH,
  type ChoosePasswordFormValues,
} from '../schemas'

/** "#clave=…" of the link. */
function keyIn(hash: string): string {
  return new URLSearchParams(hash.slice(1)).get('clave') ?? ''
}

/** Where someone of the staff chooses their password with a single-use link. */
export function ChoosePasswordPage() {
  const key = useLinkKey()
  return (
    <Card className="p-6 shadow-md sm:p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Elegí tu contraseña</h1>
      {key === '' ? (
        <div className="mt-4">
          <Unusable message="A este enlace le falta una parte. Abrilo completo, como te lo mandaron." />
        </div>
      ) : (
        <LinkContent key={key} linkKey={key} />
      )}
    </Card>
  )
}

/** The key of the link, taken out of the address at once so it does not stay in sight nor in the history. */
function useLinkKey(): string {
  const { hash, pathname } = useLocation()
  const navigate = useNavigate()
  const incoming = keyIn(hash)
  const [key, setKey] = useState(incoming)
  if (incoming !== '' && incoming !== key) setKey(incoming)

  useEffect(() => {
    if (hash !== '') void navigate(pathname, { replace: true })
  }, [hash, pathname, navigate])
  return key
}

function LinkContent({ linkKey }: { readonly linkKey: string }) {
  const owner = useQuery({
    queryKey: ['account-link', linkKey],
    queryFn: ({ signal }) => getLinkOwner(linkKey, signal),
    staleTime: Infinity,
    gcTime: 0,
  })
  if (owner.isPending) return <Spinner label="Revisando el enlace…" />
  if (owner.isError) {
    return (
      <div className="mt-4">
        <Unusable message={owner.error.message} />
      </div>
    )
  }
  return (
    <>
      <p className="mt-1 mb-6 text-sm text-ink-muted">
        Hola, {owner.data.name}. Vas a ingresar con el teléfono{' '}
        <span className="font-medium whitespace-nowrap text-ink">{owner.data.phone}</span> y esta
        contraseña.
      </p>
      <ChoosePasswordForm linkKey={linkKey} phone={owner.data.phone} />
    </>
  )
}

function Unusable({ message }: { readonly message: string }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Alert tone="error">{message}</Alert>
      <ButtonLink to={LOGIN_PATH} variant="secondary">
        Ir a ingresar
      </ButtonLink>
    </div>
  )
}

function ChoosePasswordForm({
  linkKey,
  phone,
}: {
  readonly linkKey: string
  readonly phone: string
}) {
  const choose = useChoosePassword()
  const navigate = useNavigate()
  const toast = useToast()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChoosePasswordFormValues>({
    resolver: zodResolver(choosePasswordSchema),
    defaultValues: { newPassword: '', repeatedPassword: '' },
  })

  const onSubmit = handleSubmit(({ newPassword }) =>
    choose.mutate(
      { key: linkKey, newPassword },
      {
        onSuccess: () => {
          toast.show({ title: 'Contraseña guardada', description: 'Ya podés ingresar con ella.' })
          void navigate(LOGIN_PATH, { replace: true })
        },
        onError: (error) => applyFieldErrors(error, ['newPassword'], setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {choose.isError && !errors.newPassword && <Alert tone="error">{choose.error.message}</Alert>}
      {/* So password managers save it with its account. */}
      <input type="hidden" name="username" autoComplete="username" value={phone} readOnly />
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
      <Button type="submit" fullWidth isLoading={choose.isPending}>
        Guardar contraseña
      </Button>
    </form>
  )
}
