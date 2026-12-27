import { ChevronDown, KeyRound, LogOut } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useLogout } from '../hooks/useAuthMutations'
import { LOGIN_PATH } from '../paths'
import { ROLE_LABELS } from '../types'
import { ChangePasswordDialog } from './ChangePasswordDialog'

/** Header button with the logged-in user's name; it opens a menu to change the password or leave. */
export function UserMenu() {
  const { data: user } = useCurrentUser()
  const [isOpen, setIsOpen] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const navigate = useNavigate()
  const logout = useLogout()

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  if (!user) {
    return null
  }

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => navigate(LOGIN_PATH, { replace: true }),
    })
  }

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className="focus-ring flex min-h-11 items-center gap-2 rounded-full py-1 pr-2 pl-1 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand"
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
        {/* Name read as "Usuario: Carlos"; the name is only shown from sm up. */}
        <span className="sr-only">Usuario:</span>{' '}
        <span className="sr-only max-w-32 truncate sm:not-sr-only">{user.name}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 text-ink-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && (
        <div
          id={menuId}
          className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-lg"
        >
          <div className="border-b border-line px-3 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-ink-muted">{ROLE_LABELS[user.role]}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              setIsChangingPassword(true)
            }}
            className="focus-ring mt-1 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium transition-colors hover:bg-surface-muted"
          >
            <KeyRound aria-hidden className="size-4" />
            Cambiar contraseña
          </button>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            className="focus-ring flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-danger-ink transition-colors hover:bg-danger-soft disabled:opacity-60"
          >
            <LogOut aria-hidden className="size-4" />
            {logout.isPending ? 'Saliendo…' : 'Salir'}
          </button>
        </div>
      )}
      {isChangingPassword && (
        <ChangePasswordDialog
          onClose={() => {
            setIsChangingPassword(false)
            // The menu item that opened it is gone: the focus goes back to the menu button.
            buttonRef.current?.focus()
          }}
        />
      )}
    </div>
  )
}
