import type { ReactNode } from 'react'
import { Link } from 'react-router'

export interface AppLayoutProps {
  readonly title: string
  /** Brand mark shown before the title. */
  readonly logo?: ReactNode
  /** Where the brand links to (the public home page unless told otherwise). */
  readonly homePath?: string
  /** Links or buttons at the right of the header. */
  readonly actions?: ReactNode
  readonly children: ReactNode
}

/** Mobile-first shell: brand header (back to the home page, actions on the right) and a narrow centered column. */
export function AppLayout({ title, logo, homePath = '/', actions, children }: AppLayoutProps) {
  return (
    <div className="min-h-dvh">
      <header className="bg-brand text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
          <Link
            to={homePath}
            className="flex items-center gap-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {logo}
            <span className="text-lg font-bold">{title}</span>
          </Link>
          {actions}
        </div>
      </header>
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6">{children}</main>
    </div>
  )
}
