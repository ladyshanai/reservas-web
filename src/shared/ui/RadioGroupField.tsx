import { useId, type InputHTMLAttributes, type Ref } from 'react'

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

/** Radio buttons inside a fieldset; the ref and handlers go to every radio (react-hook-form). */
export function RadioGroupField({ legend, options, error, ref, ...rest }: RadioGroupFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 has-[:checked]:border-brand has-[:checked]:ring-1 has-[:checked]:ring-brand"
          >
            <input type="radio" value={option.value} ref={ref} {...rest} />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  )
}
