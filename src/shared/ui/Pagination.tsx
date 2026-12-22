import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

export interface PaginationProps {
  /** Page being shown; the first one is 0. */
  readonly page: number
  readonly pageSize: number
  readonly total: number
  readonly onChange: (page: number) => void
}

/** "21–40 de 57" with the previous and next pages; nothing when everything fits in one. */
export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  if (total <= pageSize) return null
  const first = page * pageSize + 1
  const last = Math.min(total, first + pageSize - 1)
  return (
    <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
      <Button
        variant="secondary"
        icon={ChevronLeft}
        className="w-auto"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
      >
        Anterior
      </Button>
      <p role="status" className="text-sm text-ink-muted tabular-nums">
        {first}–{last} de {total}
      </p>
      <Button
        variant="secondary"
        className="w-auto"
        disabled={last >= total}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
        <ChevronRight aria-hidden className="size-4 shrink-0" />
      </Button>
    </nav>
  )
}
