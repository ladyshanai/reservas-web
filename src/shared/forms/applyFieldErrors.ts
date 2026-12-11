import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '../api'

/**
 * Shows the backend validation errors under each form field.
 * Returns true when at least one field error was applied, so the caller can skip the generic alert.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  fields: ReadonlyArray<Path<T>>,
  setError: UseFormSetError<T>,
): boolean {
  if (!(error instanceof ApiError)) {
    return false
  }
  let applied = false
  for (const field of fields) {
    const message = error.fieldErrors[field]
    if (message) {
      setError(field, { type: 'server', message })
      applied = true
    }
  }
  return applied
}
