import type { ReactNode } from 'react'

export interface PageHeaderProps {
  readonly title: string
  readonly description?: ReactNode
  /** Main actions of the page, at the right on desktop and below on phones. */
  readonly actions?: ReactNode
  /** Something above the title, e.g. a "Volver" link. */
  readonly before?: ReactNode
}

/** The page's h1 with its description and actions. */
export function PageHeader({ title, description, actions, before }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      {before}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h1>
          {description && <p className="text-base text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}
