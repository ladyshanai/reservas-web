/** Customers have no account: only the company logs in. */
export type Role = 'ADMIN'

export interface CurrentUser {
  readonly id: number
  readonly name: string
  readonly role: Role
}

export interface PasswordChange {
  readonly currentPassword: string
  readonly newPassword: string
}

export interface LoginCredentials {
  readonly phone: string
  readonly password: string
}
