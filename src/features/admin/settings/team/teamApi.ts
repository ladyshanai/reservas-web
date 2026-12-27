import { apiRequest } from '../../../../shared/api'
import type { AccessLink, Invitation, MemberChange, NewMember, TeamMember } from './types'

const TEAM = '/admin/team'

export function getTeam(signal?: AbortSignal): Promise<TeamMember[]> {
  return apiRequest<TeamMember[]>(TEAM, { signal })
}

export function inviteMember(member: NewMember): Promise<Invitation> {
  return apiRequest<Invitation>(TEAM, { method: 'POST', body: member })
}

export function changeMember(memberId: number, change: MemberChange): Promise<TeamMember> {
  return apiRequest<TeamMember>(`${TEAM}/${memberId}`, { method: 'PATCH', body: change })
}

/** The link the account had stops working. */
export function createAccessLink(memberId: number, currentPassword: string): Promise<AccessLink> {
  return apiRequest<AccessLink>(`${TEAM}/${memberId}/links`, {
    method: 'POST',
    body: { currentPassword },
  })
}
