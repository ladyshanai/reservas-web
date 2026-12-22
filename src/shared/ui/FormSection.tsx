import type { ReactNode } from 'react'
import { classNames } from './classNames'

export interface FormSectionProps {
  readonly title?: string
  readonly description?: string
  /** Two columns where the form is wide enough, whatever the screen (e.g. "Desde" and "Hasta" side by side); one on phones. */
  readonly columns?: 1 | 2
  readonly children: ReactNode
}

/** A group of related fields with an optional title and help text. */
export function FormSection({ title, description, columns = 1, children }: FormSectionProps) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      {title && (
        <legend className="mb-3 flex flex-col gap-0.5">
          <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
            {title}
          </span>
          {description && <span className="text-sm text-ink-muted">{description}</span>}
        </legend>
      )}
      <div className="@container">
        <div className={classNames('grid gap-4', columns === 2 && '@md:grid-cols-2')}>
          {children}
        </div>
      </div>
    </fieldset>
  )
}
