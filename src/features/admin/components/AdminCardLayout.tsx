import type { ReactNode } from 'react'
import { Card } from '../../../shared/ui'

export interface AdminCardLayoutProps {
  /** Accessible name of the card (who and what), so each card can be found in the list. */
  readonly label: string
  readonly role?: 'article' | 'region'
  readonly title: ReactNode
  /** Status or counter at the right of the title. */
  readonly status?: ReactNode
  readonly children: ReactNode
  /** Buttons and forms of the card, separated from the details. */
  readonly actions?: ReactNode
  /** h2 when the card sits right under the page title, h3 under a section heading. */
  readonly headingLevel?: 'h2' | 'h3'
}

/** Shared frame of the admin list cards: title + status, details and an actions footer. */
export function AdminCardLayout({
  label,
  role = 'article',
  title,
  status,
  children,
  actions,
  headingLevel: Heading = 'h3',
}: AdminCardLayoutProps) {
  const Element = role === 'article' ? 'article' : 'section'
  return (
    <Card padding="none">
      <Element aria-label={label} className="flex flex-col">
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <Heading className="min-w-0 font-semibold text-ink">{title}</Heading>
            {status && <div className="shrink-0">{status}</div>}
          </div>
          {children}
        </div>
        {actions && (
          <div className="flex flex-col gap-3 rounded-b-xl border-t border-line bg-canvas px-4 py-3 sm:px-5">
            {actions}
          </div>
        )}
      </Element>
    </Card>
  )
}
