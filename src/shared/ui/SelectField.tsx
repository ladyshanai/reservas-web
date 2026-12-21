import { ChevronDown } from 'lucide-react'
import { useId, type Ref, type SelectHTMLAttributes } from 'react'
import { FieldMessages } from './FieldMessages'
import { controlClasses, fieldIds } from './fieldStyles'
import type { RadioOption } from './RadioGroupField'

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  readonly label: string
  readonly options: readonly RadioOption[]
  readonly error?: string
  readonly hint?: string
  readonly ref?: Ref<HTMLSelectElement>
}

export function SelectField({
  label,
  options,
  error,
  hint,
  className,
  ref,
  ...rest
}: SelectFieldProps) {
  const id = useId()
  const { hintId, errorId, describedBy } = fieldIds(id, hint, error)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(
            Boolean(error),
            `min-h-11 cursor-pointer appearance-none py-2 pr-10 ${className ?? ''}`,
          )}
          {...rest}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
        />
      </div>
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}
