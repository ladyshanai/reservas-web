import { useId, type InputHTMLAttributes, type Ref } from 'react'
import { FieldMessages } from './FieldMessages'

export interface RadioOption {
  readonly value: string
  readonly label: string
}

export interface RadioGroupFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'value'
> {
  readonly legend: string
  readonly options: readonly RadioOption[]
  readonly error?: string
  readonly ref?: Ref<HTMLInputElement>
}

/** Radio buttons as selectable chips inside a fieldset; the ref and handlers go to every radio (react-hook-form). */
export function RadioGroupField({ legend, options, error, ref, ...rest }: RadioGroupFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <fieldset className="flex flex-col gap-1.5" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-medium shadow-xs transition-colors hover:border-ink-muted has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:ring-3 has-focus-visible:ring-brand/30"
          >
            <input
              type="radio"
              value={option.value}
              ref={ref}
              className="size-4 accent-brand"
              {...rest}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldMessages hintId={`${id}-hint`} errorId={errorId} error={error} />
    </fieldset>
  )
}
