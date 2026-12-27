import { KeyRound, Power, UserCog, UserX } from 'lucide-react'
import { useState } from 'react'
import { Alert, Badge, Button, ConfirmButton } from '../../../../shared/ui'
import { ROLE_LABELS } from '../../../auth'
import { ChangeRoleDialog, NewLinkDialog, ReactivateDialog } from './MemberDialogs'
import { otherRole, type TeamMember } from './types'
import { useChangeMember } from './useTeam'

export interface TeamMemberItemProps {
  readonly member: TeamMember
  /** Nobody changes their own account here: that way the company never ends without an administrator. */
  readonly isSelf: boolean
}

type OpenDialog = 'ROLE' | 'LINK' | 'REACTIVATE'

const DIALOGS = {
  ROLE: ChangeRoleDialog,
  LINK: NewLinkDialog,
  REACTIVATE: ReactivateDialog,
} as const

/** One person of the team. Accounts are never deleted: they tell who recorded each payment. */
export function TeamMemberItem({ member, isSelf }: TeamMemberItemProps) {
  const [open, setOpen] = useState<OpenDialog | null>(null)
  const change = useChangeMember(member)
  const { name, phone, role, active, pending } = member
  const Dialog = open && DIALOGS[open]

  return (
    <li aria-label={name} className="flex flex-col gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="font-semibold break-words text-ink">{name}</h3>
          <Badge tone={role === 'ADMIN' ? 'brand' : 'neutral'}>{ROLE_LABELS[role]}</Badge>
          {isSelf && <Badge>Vos</Badge>}
          {!active && <Badge tone="danger">Desactivada</Badge>}
        </div>
        <p className="text-sm text-ink-muted">{phone}</p>
        {active && pending && (
          <p className="text-sm text-warning-ink">Todavía no eligió su contraseña.</p>
        )}
      </div>
      {change.isError && !open && <Alert tone="error">{change.error.message}</Alert>}
      {!isSelf && (
        <div className="flex flex-wrap gap-2">
          {active ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                icon={KeyRound}
                className="max-sm:w-auto"
                onClick={() => setOpen('LINK')}
              >
                Nuevo enlace
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={UserCog}
                className="max-sm:w-auto"
                onClick={() => setOpen('ROLE')}
              >
                Pasar a {ROLE_LABELS[otherRole(role)].toLowerCase()}
              </Button>
              <ConfirmButton
                label="Desactivar"
                question={`¿Desactivar la cuenta de ${name}? Deja de entrar al panel en este momento. Lo que hizo queda registrado.`}
                confirmLabel="Sí, desactivar"
                variant="danger-ghost"
                icon={UserX}
                className="max-sm:w-auto"
                isLoading={change.isPending}
                onConfirm={() => change.mutate({ active: false })}
              />
            </>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              icon={Power}
              className="max-sm:w-auto"
              onClick={() => setOpen('REACTIVATE')}
            >
              Reactivar
            </Button>
          )}
        </div>
      )}
      {Dialog && <Dialog member={member} onClose={() => setOpen(null)} />}
    </li>
  )
}
