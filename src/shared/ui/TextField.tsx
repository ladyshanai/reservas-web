import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { classNames } from './classNames'
import { FieldMessages } from './FieldMessages'
import { controlClasses, fieldIds } from './fieldStyles'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  readonly label: string
  /** Validation message; marks the field as invalid for assistive technologies. */
  readonly error?: string
  readonly hint?: string
  /** Short mark or icon inside the field, before the text ("$"). Decorative: the label says what it is. */
  readonly leading?: ReactNode
  /** Button inside the field, at the end (44 px wide). */
  readonly trailing?: ReactNode
  readonly ref?: Ref<HTMLInputElement>
}

export function TextField({
  label,
  error,
  hint,
  leading,
  trailing,
  className,
  ...rest
}: TextFieldProps) {
  const id = useId()
  const { hintId, errorId, describedBy } = fieldIds(id, hint, error)

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        {leading && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted"
          >
            {leading}
          </span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(
            Boolean(error),
            classNames(
              rest.type === 'file' ? 'py-2 text-sm' : 'min-h-11 py-2',
              Boolean(leading) && 'pl-9',
              Boolean(trailing) && 'pr-11',
              className,
            ),
          )}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div>}
      </div>
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}
