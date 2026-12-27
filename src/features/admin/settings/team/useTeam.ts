import { useQuery } from '@tanstack/react-query'
import { ROLE_LABELS } from '../../../auth'
import { adminKeys } from '../../hooks/useAdmin'
import { useSettingsMutation } from '../hooks/useSettings'
import { changeMember, createAccessLink, getTeam, inviteMember } from './teamApi'
import type { MemberChange, NewMember, TeamMember } from './types'

export function useTeam() {
  return useQuery({
    queryKey: [...adminKeys.all, 'team'],
    queryFn: ({ signal }) => getTeam(signal),
  })
}

/** No toast: the link to hand over stays on the page. */
export function useInviteMember() {
  return useSettingsMutation(
    (member: NewMember) => inviteMember(member),
    () => undefined,
  )
}

export function useCreateAccessLink(memberId: number) {
  return useSettingsMutation(
    (currentPassword: string) => createAccessLink(memberId, currentPassword),
    () => undefined,
  )
}

export function useChangeMember({ id, active }: TeamMember) {
  return useSettingsMutation(
    (change: MemberChange) => changeMember(id, change),
    (saved) => {
      if (saved.active !== active) {
        return saved.active
          ? { title: 'Cuenta reactivada', description: `${saved.name} ya puede ingresar.` }
          : {
              title: 'Cuenta desactivada',
              description: `${saved.name} ya no puede entrar al panel.`,
            }
      }
      return { title: 'Rol cambiado', description: `${saved.name}: ${ROLE_LABELS[saved.role]}.` }
    },
  )
}
