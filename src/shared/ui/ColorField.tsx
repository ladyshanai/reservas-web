import { useId, type Ref } from 'react'
import { FieldMessages } from './FieldMessages'
import { controlClasses, fieldIds } from './fieldStyles'

export interface ColorFieldProps {
  readonly label: string
  /** "#rrggbb", or what is being typed. */
  readonly value: string
  readonly onChange: (color: string) => void
  readonly onBlur?: () => void
  readonly name?: string
  readonly error?: string
  readonly hint?: string
  readonly ref?: Ref<HTMLInputElement>
}

const FULL_COLOR = /^#[0-9a-f]{6}$/i

/** A color, typed ("#1D4ED8") or chosen with the picker of the device. */
export function ColorField({
  label,
  value,
  onChange,
  onBlur,
  name,
  error,
  hint,
  ref,
}: ColorFieldProps) {
  const id = useId()
  const { hintId, errorId, describedBy } = fieldIds(id, hint, error)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label}: elegir`}
          // The picker only takes complete colors: while one is typed it keeps the darkest.
          value={FULL_COLOR.test(value) ? value.toLowerCase() : '#000000'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="focus-ring h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line-strong bg-surface p-1"
        />
        <input
          id={id}
          ref={ref}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          onBlur={onBlur}
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClasses(Boolean(error), 'min-h-11 py-2 font-mono uppercase')}
        />
      </div>
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}
