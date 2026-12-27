import { useEffect, useId, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useFocusOnNavigation } from '../../../../shared/hooks/useFocusOnNavigation'
import { classNames } from '../../../../shared/ui/classNames'
import { SkipLink } from '../../../../shared/ui/SkipLink'
import { AdminSidebar } from './AdminSidebar'
import { AdminTopbar } from './AdminTopbar'
import { useSidebarCollapsed } from './useSidebarCollapsed'

const MAIN_ID = 'contenido'

/**
 * Company panel: fixed sidebar on desktop (it can shrink to icons), drawer on mobile (Escape, the backdrop or a link close
 * it; the page behind is inert meanwhile), top bar and the section below.
 */
export function AdminShell() {
  const { pathname } = useLocation()
  const sidebarId = useId()
  // The drawer belongs to the page it was opened on: moving to another section closes it.
  const [openOn, setOpenOn] = useState<string | null>(null)
  const isOpen = openOn === pathname
  const { isCollapsed, toggle } = useSidebarCollapsed()
  const sidebarRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const wasOpen = useRef(false)
  const mainRef = useRef<HTMLElement>(null)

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

  // After the effect above: choosing a section in the drawer closes it and goes to the content.
  useFocusOnNavigation(mainRef)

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
        isCollapsed={isCollapsed}
        onToggleCollapsed={toggle}
        onClose={() => setOpenOn(null)}
      />
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setOpenOn(null)}
          className="fixed inset-0 z-30 bg-overlay lg:hidden"
        />
      )}
      <div
        inert={isOpen}
        className={classNames('flex min-h-dvh flex-col', isCollapsed ? 'lg:pl-18' : 'lg:pl-64')}
      >
        <AdminTopbar
          sidebarId={sidebarId}
          isSidebarOpen={isOpen}
          onOpenSidebar={() => setOpenOn(pathname)}
          menuButtonRef={menuButtonRef}
        />
        <main
          ref={mainRef}
          id={MAIN_ID}
          tabIndex={-1}
          className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-5 px-4 py-5 outline-none sm:px-6 lg:px-8 lg:py-6"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
