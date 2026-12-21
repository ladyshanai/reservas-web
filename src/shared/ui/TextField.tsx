import { useId, type InputHTMLAttributes } from 'react'
import { FieldMessages } from './FieldMessages'
import { controlClasses, fieldIds } from './fieldStyles'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  readonly label: string
  /** Validation message; marks the field as invalid for assistive technologies. */
  readonly error?: string
  readonly hint?: string
}

export function TextField({ label, error, hint, className, ...rest }: TextFieldProps) {
  const id = useId()
  const { hintId, errorId, describedBy } = fieldIds(id, hint, error)

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={controlClasses(Boolean(error), classNameFor(rest.type, className))}
        {...rest}
      />
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}

/** Same height for every input; file inputs keep their own padding. */
function classNameFor(type: string | undefined, className: string | undefined) {
  return [type === 'file' ? 'py-2 text-sm' : 'min-h-11 py-2', className].filter(Boolean).join(' ')
}
