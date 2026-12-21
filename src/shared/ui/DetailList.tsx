import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export interface Detail {
  readonly icon: LucideIcon
  /** What the value is ("Fecha", "Recorrido"); read by screen readers, the icon shows it on screen. */
  readonly label: string
  readonly value: ReactNode
}

export interface DetailListProps {
  readonly items: readonly (Detail | false | null | undefined)[]
}

/** Summary of a booking: one line per detail, each with its icon. */
export function DetailList({ items }: DetailListProps) {
  return (
    <dl className="flex flex-col gap-2.5 text-sm">
      {items.filter(Boolean).map((item) => {
        const { icon: Icon, label, value } = item as Detail
        return (
          <div key={label} className="flex items-start gap-3">
            <dt className="flex items-center">
              <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
              <span className="sr-only">{label}</span>
            </dt>
            <dd className="min-w-0 text-ink first-letter:uppercase">{value}</dd>
          </div>
        )
      })}
    </dl>
  )
}
