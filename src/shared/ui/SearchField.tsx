import { Search } from 'lucide-react'
import { TextField, type TextFieldProps } from './TextField'

export type SearchFieldProps = Omit<
  TextFieldProps,
  'leading' | 'trailing' | 'type' | 'value' | 'onChange'
> & {
  readonly value: string
  readonly onChange: (value: string) => void
}

/** Text that filters the list of the page while typing. */
export function SearchField({ onChange, ...rest }: SearchFieldProps) {
  return (
    <TextField
      {...rest}
      type="search"
      autoComplete="off"
      leading={<Search className="size-4" />}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
