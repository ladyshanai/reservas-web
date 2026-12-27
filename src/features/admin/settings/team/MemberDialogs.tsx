import { Button, Modal } from '../../../../shared/ui'
import { ROLE_LABELS, type Role } from '../../../auth'
import { PasswordForm } from '../components/PasswordForm'
import { AccessLinkNotice } from './AccessLinkNotice'
import { otherRole, type TeamMember } from './types'
import { useChangeMember, useCreateAccessLink } from './useTeam'

export interface MemberDialogProps {
  readonly member: TeamMember
  readonly onClose: () => void
}

const ROLE_EFFECT: Record<Role, string> = {
  ADMIN:
    'Va a poder cambiar la configuración, devolver dinero, cancelar salidas y manejar el equipo.',
  OPERATOR:
    'Va a poder manejar reservas, paquetes, viajes y cobros, pero no la configuración, las devoluciones ni el equipo.',
}

export function ChangeRoleDialog({ member, onClose }: MemberDialogProps) {
  const change = useChangeMember(member)
  const role = otherRole(member.role)
  return (
    <Modal
      isOpen
      title={`${member.name}: pasar a ${ROLE_LABELS[role].toLowerCase()}`}
      description={`${ROLE_EFFECT[role]} Vale desde ahora.`}
      onClose={onClose}
    >
      <PasswordForm
        submitLabel="Cambiar rol"
        mutation={change}
        onSubmit={(currentPassword, onError) =>
          change.mutate({ role, currentPassword }, { onSuccess: onClose, onError })
        }
      />
    </Modal>
  )
}

export function ReactivateDialog({ member, onClose }: MemberDialogProps) {
  const change = useChangeMember(member)
  return (
    <Modal
      isOpen
      title={`Reactivar a ${member.name}`}
      description={`Vuelve a entrar al panel como ${ROLE_LABELS[member.role].toLowerCase()}, con la contraseña que tenía.`}
      onClose={onClose}
    >
      <PasswordForm
        submitLabel="Reactivar"
        mutation={change}
        onSubmit={(currentPassword, onError) =>
          change.mutate({ active: true, currentPassword }, { onSuccess: onClose, onError })
        }
      />
    </Modal>
  )
}

export function NewLinkDialog({ member, onClose }: MemberDialogProps) {
  const create = useCreateAccessLink(member.id)
  return (
    <Modal
      isOpen
      title={`Nuevo enlace para ${member.name}`}
      description="Con él elige una contraseña nueva. Al usarlo se cierran sus sesiones abiertas, y el enlace anterior deja de servir."
      onClose={onClose}
    >
      {create.data ? (
        <div className="flex flex-col gap-4">
          <AccessLinkNotice name={member.name} link={create.data} />
          <Button variant="secondary" onClick={onClose}>
            Listo
          </Button>
        </div>
      ) : (
        <PasswordForm
          submitLabel="Generar enlace"
          mutation={create}
          onSubmit={(currentPassword, onError) => create.mutate(currentPassword, { onError })}
        />
      )}
    </Modal>
  )
}
