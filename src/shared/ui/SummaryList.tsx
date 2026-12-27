import type { ReactNode } from 'react'

export interface SummaryItem {
  readonly label: string
  readonly value: ReactNode
}

export interface SummaryListProps {
  /** Lines without data are left out, so a summary never shows an empty field. */
  readonly items: readonly (SummaryItem | false | null | undefined)[]
}

/** Data of a booking, with its name at the left and its value at the right. */
export function SummaryList({ items }: SummaryListProps) {
  return (
    <dl className="flex flex-col gap-3">
      {items
        .filter((item): item is SummaryItem => Boolean(item))
        .map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-ink-muted">{label}</dt>
            <dd className="min-w-0 text-right font-medium wrap-anywhere text-ink">{value}</dd>
          </div>
        ))}
    </dl>
  )
}
