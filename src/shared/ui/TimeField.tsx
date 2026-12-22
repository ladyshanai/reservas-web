import type { ChangeEvent, FocusEvent } from 'react'
import { maskTime, normalizeTime } from './inputMasks'
import { TextField, type TextFieldProps } from './TextField'

export type TimeFieldProps = Omit<
  TextFieldProps,
  'leading' | 'trailing' | 'inputMode' | 'type' | 'placeholder' | 'maxLength'
>

/**
 * Time of day as "HH:MM", always 24 h (the native control may show AM/PM, depending on the
 * browser). Works with register(): the value of the form is the text itself.
 */
export function TimeField({ onChange, onBlur, ...rest }: TimeFieldProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { target } = event
    // Only while typing at the end: rewriting the text in the middle would move the caret.
    if (target.selectionStart === target.value.length) target.value = maskTime(target.value)
    onChange?.(event)
  }
  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    // The form library reads the text on blur too, so it keeps the tidy version ("3:00" -> "03:00").
    event.target.value = normalizeTime(event.target.value)
    onBlur?.(event)
  }
  return (
    <TextField
      {...rest}
      inputMode="numeric"
      autoComplete="off"
      placeholder="HH:MM"
      maxLength={5}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  )
}
