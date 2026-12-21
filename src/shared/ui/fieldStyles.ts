import { classNames } from './classNames'

/** Look of every text-like control (input, textarea, select), so all forms match. */
export function controlClasses(hasError: boolean, className?: string): string {
  return classNames(
    'w-full rounded-lg border bg-surface px-3 text-base text-ink shadow-xs transition-[border-color,box-shadow]',
    'placeholder:text-ink-subtle',
    'focus:border-brand focus:ring-3 focus:ring-brand/20 focus:outline-none',
    'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted',
    hasError
      ? 'border-danger focus:border-danger focus:ring-danger/20'
      : 'border-line-strong hover:border-ink-muted',
    className,
  )
}

/** Ids that tie a control to its hint and error (aria-describedby). */
export function fieldIds(id: string, hint?: string, error?: string) {
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return {
    hintId,
    errorId,
    describedBy: [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined,
  }
}
