import { useId, type InputHTMLAttributes, type Ref } from 'react'

export interface CheckboxFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id'
> {
  readonly label: string
  readonly hint?: string
  readonly ref?: Ref<HTMLInputElement>
}

export function CheckboxField({ label, hint, ref, ...rest }: CheckboxFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-ink"
      >
        <input
          id={id}
          type="checkbox"
          className="focus-ring size-5 shrink-0 cursor-pointer rounded accent-brand"
          aria-describedby={hint ? hintId : undefined}
          ref={ref}
          {...rest}
        />
        {label}
      </label>
      {hint && (
        <p id={hintId} className="-mt-2 pl-8 text-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
