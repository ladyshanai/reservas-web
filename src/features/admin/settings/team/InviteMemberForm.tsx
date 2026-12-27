import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import {
  Alert,
  Button,
  CardHeader,
  PasswordField,
  SelectField,
  TextField,
} from '../../../../shared/ui'
import { ROLE_LABELS } from '../../../auth'
import { AccessLinkNotice } from './AccessLinkNotice'
import { inviteSchema, type InviteFormValues } from './schemas'
import { useInviteMember } from './useTeam'

const ROLE_OPTIONS = [
  { value: 'OPERATOR', label: ROLE_LABELS.OPERATOR },
  { value: 'ADMIN', label: ROLE_LABELS.ADMIN },
]

const EMPTY: InviteFormValues = { name: '', phone: '', role: 'OPERATOR', currentPassword: '' }

/** Adds someone to the team. The company never knows their password: a link lets them choose it. */
export function InviteMemberForm() {
  const invite = useInviteMember()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<InviteFormValues>({ resolver: zodResolver(inviteSchema), defaultValues: EMPTY })

  const onSubmit = handleSubmit((values) =>
    invite.mutate(values, {
      onSuccess: () => reset(EMPTY),
      onError: (error) =>
        applyFieldErrors(error, ['name', 'phone', 'role', 'currentPassword'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Sumar a alguien"
        description="Te damos un enlace para que esa persona elija su contraseña."
      />
      {invite.data && <AccessLinkNotice name={invite.data.member.name} link={invite.data.link} />}
      {invite.isError && Object.keys(errors).length === 0 && (
        <Alert tone="error">{invite.error.message}</Alert>
      )}
      <TextField
        label="Nombre"
        maxLength={120}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <TextField
        label="Teléfono"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        hint="Con este número va a ingresar."
        error={errors.phone?.message}
        {...register('phone')}
      />
      <SelectField
        label="Rol"
        options={ROLE_OPTIONS}
        error={errors.role?.message}
        {...register('role')}
      />
      <PasswordField
        label="Tu contraseña"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <Button type="submit" icon={UserPlus} isLoading={invite.isPending}>
        Sumar al equipo
      </Button>
    </form>
  )
}
