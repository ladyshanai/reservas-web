import { ChevronRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../../../shared/ui'
import type { PendingTask } from './pendingTasks'

/** What waits for the company; each line leads to where it is solved. */
export function PendingTaskList({ tasks }: { readonly tasks: readonly PendingTask[] }) {
  if (tasks.length === 0) {
    return (
      <EmptyState
        isCompact
        icon={CircleCheck}
        title="Está todo al día."
        description="No hay nada pendiente de tu parte."
      />
    )
  }
  return (
    <ul className="-mx-4 -mb-4 divide-y divide-line border-t border-line sm:-mx-5 sm:-mb-5">
      {tasks.map(({ key, icon: Icon, title, description, to }) => (
        <li key={key}>
          <Link
            to={to}
            className="focus-ring flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-muted sm:px-5"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning-ink">
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium text-ink">{title}</span>{' '}
              <span className="text-xs text-ink">{description}</span>
            </span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
