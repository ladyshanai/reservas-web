import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login, logout } from '../api/authApi'
import type { CurrentUser, LoginCredentials } from '../types'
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
