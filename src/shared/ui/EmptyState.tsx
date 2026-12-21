import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export interface EmptyStateProps {
  readonly icon: LucideIcon
  readonly title: string
  readonly description?: string
  /** Optional button or link to fill the empty space. */
  readonly action?: ReactNode
}

/** What a list shows when it has nothing yet: icon, title and a short explanation. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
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
