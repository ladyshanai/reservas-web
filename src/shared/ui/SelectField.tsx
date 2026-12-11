import { useId, type Ref, type SelectHTMLAttributes } from 'react'
import { classNames } from './classNames'
import type { RadioOption } from './RadioGroupField'

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  readonly label: string
  readonly options: readonly RadioOption[]
  readonly error?: string
  readonly ref?: Ref<HTMLSelectElement>
}

export function SelectField({ label, options, error, className, ref, ...rest }: SelectFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={classNames(
          'min-h-11 rounded-lg border bg-white px-3',
          'focus:outline-2 focus:outline-offset-1 focus:outline-brand',
          error ? 'border-red-700' : 'border-slate-300',
          className,
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
