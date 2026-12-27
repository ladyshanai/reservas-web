import { useId, type ReactNode } from 'react'
import { Button } from './Button'
import { Card } from './Card'

export interface ReviewItem {
  readonly label: string
  readonly value: ReactNode
}

export interface ReviewSectionProps {
  readonly title: string
  /** Lines without data are left out, so a review never shows an empty field. */
  readonly items: readonly (ReviewItem | false | null | undefined)[]
  /** Goes back to where this data is filled in; without it there is no "Editar". */
  readonly onEdit?: () => void
}

/** Part of what the customer is about to confirm, with the way back to change it. */
export function ReviewSection({ title, items, onEdit }: ReviewSectionProps) {
  const titleId = useId()
  return (
    <Card role="group" aria-labelledby={titleId}>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 id={titleId} className="text-lg font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            className="-mr-3 !w-auto"
            aria-label={`Editar ${title}`}
            onClick={onEdit}
          >
            Editar
          </Button>
        )}
      </div>
      <dl className="mt-2 flex flex-col gap-3">
        {items
          .filter((item): item is ReviewItem => Boolean(item))
          .map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="shrink-0 text-ink-muted">{label}</dt>
              <dd className="min-w-0 text-right font-medium wrap-anywhere text-ink">{value}</dd>
            </div>
          ))}
      </dl>
    </Card>
  )
}
