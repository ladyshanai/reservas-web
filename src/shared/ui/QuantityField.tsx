import { Minus, Plus } from 'lucide-react'
import { useId, type Ref } from 'react'
import { FieldMessages } from './FieldMessages'

export interface QuantityFieldProps {
  readonly label: string
  readonly value: number
  readonly onChange: (value: number) => void
  readonly min?: number
  readonly max: number
  readonly hint?: string
  readonly error?: string
  /** Gets the focus when the form points to an error here. */
  readonly ref?: Ref<HTMLDivElement>
}

const STEP_CLASSES =
  'focus-ring flex size-12 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink shadow-xs transition-colors hover:bg-surface-muted aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-surface'

/** A small amount chosen with minus and plus buttons, e.g. passengers. The backend has the last word on the limits. */
export function QuantityField({
  label,
  value,
  onChange,
  min = 1,
  max,
  hint,
  error,
  ref,
}: QuantityFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  const canSubtract = value > min
  const canAdd = value < max

  return (
    <div className="flex flex-col gap-1.5">
      <div
        ref={ref}
        role="group"
        tabIndex={-1}
        aria-labelledby={id}
        aria-describedby={describedBy}
        className="focus-ring flex items-center justify-between gap-3 rounded-lg"
      >
        <span id={id} className="font-medium text-ink">
          {label}
        </span>
        {/* aria-disabled and not disabled: a button that turns off under the finger would lose the focus. */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Quitar uno"
            aria-disabled={!canSubtract}
            className={STEP_CLASSES}
            onClick={() => canSubtract && onChange(value - 1)}
          >
            <Minus aria-hidden className="size-5" />
          </button>
          <output aria-live="polite" className="min-w-8 text-center text-xl font-semibold text-ink">
            {value}
          </output>
          <button
            type="button"
            aria-label="Agregar uno"
            aria-disabled={!canAdd}
            className={STEP_CLASSES}
            onClick={() => canAdd && onChange(value + 1)}
          >
            <Plus aria-hidden className="size-5" />
          </button>
        </div>
      </div>
      <FieldMessages hintId={hintId} errorId={errorId} hint={hint} error={error} />
    </div>
  )
}
