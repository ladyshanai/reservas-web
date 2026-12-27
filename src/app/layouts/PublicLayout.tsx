import { useRef } from 'react'
import { Ticket } from 'lucide-react'
import { Link, Outlet } from 'react-router'
import { CompanyBrand, CompanyFooter, useCompany } from '../../features/company'
import { useFocusOnNavigation } from '../../shared/hooks/useFocusOnNavigation'
import { MY_BOOKING_PATH } from '../../shared/routing/paths'
import { SkipLink } from '../../shared/ui/SkipLink'

const MAIN_ID = 'contenido'

/**
 * Customers' layout: light header with the company and "Mis reservas", centered content, and
 * its contact and conditions at the bottom of every page.
 */
export function PublicLayout() {
  const { data: company } = useCompany()
  const main = useRef<HTMLElement>(null)
  useFocusOnNavigation(main)
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink targetId={MAIN_ID} />
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <CompanyBrand company={company} to="/" />
          <Link
            to={MY_BOOKING_PATH}
            className="focus-ring inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm font-semibold text-brand shadow-xs transition-colors hover:border-brand-muted hover:bg-brand-soft sm:px-4"
          >
            {/* Phones need the room for the name of the company. */}
            <Ticket aria-hidden className="hidden size-4 sm:block" />
            Mis reservas
          </Link>
        </div>
      </header>
      <main
        ref={main}
        id={MAIN_ID}
        tabIndex={-1}
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 outline-none sm:px-6 sm:py-12"
      >
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface text-sm text-ink-muted">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          {company ? <CompanyFooter company={company} /> : <p>Reservas online de la empresa.</p>}
        </div>
      </footer>
    </div>
  )
}
