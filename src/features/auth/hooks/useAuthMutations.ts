import { useQueryClient } from '@tanstack/react-query'
import { useSingleMutation } from '../../../shared/hooks/useSingleMutation'
import { changePassword, choosePassword, login, logout } from '../api/authApi'
import type { CurrentUser, LoginCredentials, PasswordChange } from '../types'
import { CURRENT_USER_QUERY_KEY, startSession } from '../session'

export function useLogin() {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: (credentials: LoginCredentials) => login(credentials),
    onSuccess: (user) => startSession(queryClient, user),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useSingleMutation({
    mutationFn: logout,
    onSettled: () => {
      // Drops every cached response of the previous user, not only the user itself.
      queryClient.clear()
      queryClient.setQueryData<CurrentUser | null>(CURRENT_USER_QUERY_KEY, null)
    },
  })
}

export function useChoosePassword() {
  return useSingleMutation({ mutationFn: choosePassword })
}

export function useChangePassword() {
  return useSingleMutation({ mutationFn: (change: PasswordChange) => changePassword(change) })
}
