import { useId } from 'react'
import { Button } from './Button'
import { Card } from './Card'
import { SummaryList, type SummaryListProps } from './SummaryList'

export interface ReviewSectionProps extends SummaryListProps {
  readonly title: string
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
      <div className="mt-2">
        <SummaryList items={items} />
      </div>
    </Card>
  )
}
