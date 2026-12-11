import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login, logout, register } from '../api/authApi'
import type { CurrentUser, LoginCredentials, Registration } from '../types'
import { CURRENT_USER_QUERY_KEY } from './useCurrentUser'

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credentials: LoginCredentials) => login(credentials),
    onSuccess: (user) => {
      queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, user)
    },
  })
}

/** Creates the account and starts the session right away (the backend does not log in on sign-up). */
export function useRegister() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (registration: Registration) => {
      await register(registration)
      return login({ phone: registration.phone, password: registration.password })
    },
    onSuccess: (user) => {
      queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, user)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      // Drops every cached response of the previous user, not only the user itself.
      queryClient.clear()
      queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, null)
    },
  })
}
