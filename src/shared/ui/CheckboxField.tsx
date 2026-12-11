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
      <label htmlFor={id} className="flex min-h-11 items-center gap-2 font-medium">
        <input
          id={id}
          type="checkbox"
          className="size-5"
          aria-describedby={hint ? hintId : undefined}
          ref={ref}
          {...rest}
        />
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-slate-600">
          {hint}
        </p>
      )}
    </div>
  )
}
