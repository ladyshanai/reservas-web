import { CircleAlert } from 'lucide-react'

export interface FieldMessagesProps {
  readonly hintId: string
  readonly errorId: string
  readonly hint?: string
  readonly error?: string
}

/** Help text and validation message under a field; the error carries an icon, not only red. */
export function FieldMessages({ hintId, errorId, hint, error }: FieldMessagesProps) {
  return (
    <>
      {hint && (
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 text-sm font-medium text-danger-ink">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </>
  )
}
