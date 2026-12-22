import { TextField, type TextFieldProps } from './TextField'

export type MoneyFieldProps = Omit<TextFieldProps, 'leading' | 'trailing' | 'inputMode' | 'type'>

/** Amount in pesos: "$" in front and the numeric keyboard on phones. The form reads it with parseAmount. */
export function MoneyField(props: MoneyFieldProps) {
  return <TextField {...props} leading="$" inputMode="decimal" />
}
