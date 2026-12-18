import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useLogout } from '../hooks/useAuthMutations'
import { LOGIN_PATH } from '../paths'

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

/** Header button with the logged-in user's name; it opens a menu with "Salir". */
export function UserMenu() {
  const { data: user } = useCurrentUser()
  const [isOpen, setIsOpen] = useState(false)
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
        type="button"
        aria-label={`Usuario: ${user.name}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen((open) => !open)}
        className={`flex min-h-11 items-center gap-2 rounded-full border border-white/70 py-1 pr-3 pl-1 text-sm font-semibold hover:bg-white/10 ${FOCUS_RING}`}
      >
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-full bg-white font-bold text-brand"
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-32 truncate">{user.name}</span>
      </button>
      {isOpen && (
        <div
          id={menuId}
          className="absolute right-0 z-10 mt-2 w-48 rounded-lg bg-white p-2 text-slate-900 shadow-lg"
        >
          <p className="truncate px-2 py-1 text-sm text-slate-600">{user.name}</p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            className="min-h-11 w-full rounded-md px-2 text-left font-semibold hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
          >
            {logout.isPending ? 'Saliendo…' : 'Salir'}
          </button>
        </div>
      )}
    </div>
  )
}
