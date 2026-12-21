import { useEffect, useId, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { SkipLink } from '../../../../shared/ui/SkipLink'
import { AdminSidebar } from './AdminSidebar'
import { AdminTopbar } from './AdminTopbar'

const MAIN_ID = 'contenido'

/**
 * Company panel: fixed sidebar on desktop, drawer on mobile (Escape, the backdrop or a link close
 * it; the page behind is inert meanwhile), top bar and the section below.
 */
export function AdminShell() {
  const { pathname } = useLocation()
  const sidebarId = useId()
  // The drawer belongs to the page it was opened on: moving to another section closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const isOpen = openOn === pathname
  const sidebarRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (isOpen) {
      sidebarRef.current?.querySelector<HTMLElement>('a, button')?.focus()
    } else if (wasOpen.current) {
      menuButtonRef.current?.focus()
    }
    wasOpen.current = isOpen
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenOn(null)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  return (
    <div className="min-h-dvh">
      {/* Inert with the page while the drawer is open: its target can't take focus then. */}
      <div inert={isOpen}>
        <SkipLink targetId={MAIN_ID} />
      </div>
      <AdminSidebar
        id={sidebarId}
        ref={sidebarRef}
        isOpen={isOpen}
        onClose={() => setOpenOn(null)}
      />
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setOpenOn(null)}
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
        />
      )}
      <div inert={isOpen} className="flex min-h-dvh flex-col lg:pl-72">
        <AdminTopbar
          sidebarId={sidebarId}
          isSidebarOpen={isOpen}
          onOpenSidebar={() => setOpenOn(pathname)}
          menuButtonRef={menuButtonRef}
        />
        <main
          id={MAIN_ID}
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
