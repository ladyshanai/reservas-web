import { Menu } from 'lucide-react'
import type { Ref } from 'react'
import { useLocation } from 'react-router'
import { UserMenu } from '../../../auth'
import { Breadcrumbs } from '../../../../shared/ui/Breadcrumbs'
import { adminBreadcrumbs } from '../../navigation'

export interface AdminTopbarProps {
  readonly sidebarId: string
  readonly isSidebarOpen: boolean
  readonly onOpenSidebar: () => void
  readonly menuButtonRef?: Ref<HTMLButtonElement>
}

/** Top bar of the panel: menu button (mobile), where you are, and the user's menu. */
export function AdminTopbar({
  sidebarId,
  isSidebarOpen,
  onOpenSidebar,
  menuButtonRef,
}: AdminTopbarProps) {
  const { pathname } = useLocation()
  const crumbs = adminBreadcrumbs(pathname)
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto flex h-14 w-full max-w-screen-2xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenSidebar}
          aria-label="Abrir menú"
          aria-controls={sidebarId}
          aria-expanded={isSidebarOpen}
          className="focus-ring -ml-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink lg:hidden"
        >
          <Menu aria-hidden className="size-5" />
        </button>
        {crumbs.length > 0 && <Breadcrumbs items={crumbs} className="min-w-0 flex-1" />}
        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
