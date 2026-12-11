export type Role = 'CUSTOMER' | 'ADMIN'

export interface CurrentUser {
  readonly id: number
  readonly name: string
  readonly role: Role
}

export interface LoginCredentials {
  readonly phone: string
  readonly password: string
}

export interface Registration extends LoginCredentials {
  readonly name: string
  readonly email?: string
}
