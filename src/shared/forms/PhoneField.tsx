import { TextField, type TextFieldProps } from '../ui'

/** How to write the customer's phone, the same wherever it is asked for. */
export const PHONE_HINT = 'Celular con código de área, sin 0 ni 15. Por ejemplo: 2475 408616.'

export type PhoneFieldProps = Omit<TextFieldProps, 'label' | 'type' | 'inputMode' | 'autoComplete'>

/** "Teléfono" of the customer: mobile keyboard, browser autofill and the common hint. */
export function PhoneField({ hint, ...rest }: PhoneFieldProps) {
  return (
    <TextField
      label="Teléfono"
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      hint={hint ? `${PHONE_HINT} ${hint}` : PHONE_HINT}
      {...rest}
    />
  )
}
