import { useNavigate } from 'react-router'
import { Button } from '../../../shared/ui'
import { useLogout } from '../hooks/useAuthMutations'
import { LOGIN_PATH } from '../paths'

export function LogoutButton() {
  const navigate = useNavigate()
  const logout = useLogout()

  const handleClick = () => {
    logout.mutate(undefined, {
      onSettled: () => navigate(LOGIN_PATH, { replace: true }),
    })
  }

  return (
    <Button variant="secondary" isLoading={logout.isPending} onClick={handleClick}>
      Salir
    </Button>
  )
}
