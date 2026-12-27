import {
  get,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormRegister,
  type UseFormReturn,
} from 'react-hook-form'
import { ApiError } from '../api'
import { applyFieldErrors } from '../forms/applyFieldErrors'
import type { WizardStep } from './BookingWizard'

/** A step of the wizard with the fields it asks for, in the order they are on the screen. */
export interface FormStep<T extends FieldValues> extends WizardStep {
  readonly fields: readonly Path<T>[]
}

/** One form asked in several steps: each checks its own fields, and an error leads to the step that has it. */
export function formSteps<T extends FieldValues>(
  form: UseFormReturn<T>,
  steps: readonly FormStep<T>[],
  goBackTo: (step: number) => void,
) {
  const goToFirst = (hasError: (field: Path<T>) => boolean) => {
    const step = steps.findIndex(({ fields }) => fields.some(hasError))
    if (step >= 0) goBackTo(step)
  }
  // Each step is checked on "Continuar"; an error goes away as soon as its field changes.
  const register: UseFormRegister<T> = (name, options) =>
    form.register(name, { ...options, onChange: () => form.clearErrors(name) } as typeof options)

  return {
    register,
    isValid: (step: number) => form.trigger(steps[step].fields, { shouldFocus: true }),
    showInvalid: (errors: FieldErrors<T>) => goToFirst((field) => Boolean(get(errors, field))),
    showServerErrors: (error: Error) => {
      applyFieldErrors(
        error,
        steps.flatMap(({ fields }) => fields),
        form.setError,
      )
      if (error instanceof ApiError) goToFirst((field) => field in error.fieldErrors)
    },
  }
}
