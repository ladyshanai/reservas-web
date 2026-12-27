/** Customers have no account: only the company logs in. An operator does the daily work, without settings nor refunds. */
export type Role = 'ADMIN' | 'OPERATOR'

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrador',
  OPERATOR: 'Operador',
}

export interface CurrentUser {
  readonly id: number
  readonly name: string
  readonly role: Role
}

export interface PasswordChange {
  readonly currentPassword: string
  readonly newPassword: string
}

/** Who an access link is for. */
export interface LinkOwner {
  readonly name: string
  readonly phone: string
}

export interface LoginCredentials {
  readonly phone: string
  readonly password: string
}
