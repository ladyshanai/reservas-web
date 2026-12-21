import { useId, type TextareaHTMLAttributes } from 'react'
import { FieldMessages } from './FieldMessages'
import { controlClasses, fieldIds } from './fieldStyles'

export interface TextAreaFieldProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id'
> {
  readonly label: string
  readonly error?: string
  readonly hint?: string
}

export function TextAreaField({ label, error, hint, className, ...rest }: TextAreaFieldProps) {
  const id = useId()
  const { hintId, errorId, describedBy } = fieldIds(id, hint, error)

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={controlClasses(Boolean(error), `py-2 ${className ?? ''}`)}
        {...rest}
      />
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}
