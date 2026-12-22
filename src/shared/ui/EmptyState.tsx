import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export interface EmptyStateProps {
  readonly icon: LucideIcon
  readonly title: string
  readonly description?: string
  /** Optional button or link to fill the empty space. */
  readonly action?: ReactNode
  /** One short row instead of a tall centered block, for lists inside the panel. */
  readonly isCompact?: boolean
}

/** What a list shows when it has nothing yet: icon, title and a short explanation. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  isCompact = false,
}: EmptyStateProps) {
  if (isCompact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-sm font-semibold text-ink">{title}</p>
          {description && <p className="text-sm text-ink-muted">{description}</p>}
        </div>
        {action && <div className="w-full sm:w-auto">{action}</div>}
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <span className="mb-1 flex size-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
        <Icon aria-hidden className="size-6" />
      </span>
      <p className="font-semibold text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
