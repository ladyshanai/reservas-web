import type { Role } from '../../../auth'

export function otherRole(role: Role): Role {
  return role === 'ADMIN' ? 'OPERATOR' : 'ADMIN'
}

export interface TeamMember {
  readonly id: number
  readonly name: string
  readonly phone: string
  readonly role: Role
  readonly active: boolean
  /** Invited, and has not chosen a password yet. */
  readonly pending: boolean
}

/** Single-use link to choose a password. The API gives it once and never again. */
export interface AccessLink {
  readonly url: string
  readonly expiresAt: string
}

export interface Invitation {
  readonly member: TeamMember
  readonly link: AccessLink
}

export interface NewMember {
  readonly name: string
  readonly phone: string
  readonly role: Role
  readonly currentPassword: string
}

/** What is left out stays as it is. The password is not needed to deactivate. */
export interface MemberChange {
  readonly role?: Role
  readonly active?: boolean
  readonly currentPassword?: string
}
