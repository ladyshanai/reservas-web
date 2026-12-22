import { CalendarDays } from 'lucide-react'
import { useState, type Ref } from 'react'
import { formatShortDate, isIsoDate, parseShortDate } from '../format/dates'
import { useToday } from '../hooks/useToday'
import { maskDate } from './inputMasks'
import { Modal } from './Modal'
import { MonthCalendar } from './MonthCalendar'
import { TextField } from './TextField'

export interface DateFieldProps {
  readonly label: string
  /** "YYYY-MM-DD", or whatever was typed while it is not a date yet ("" when empty). */
  readonly value: string
  readonly onChange: (value: string) => void
  readonly onBlur?: () => void
  readonly name?: string
  readonly ref?: Ref<HTMLInputElement>
  /** First day the calendar lets choose, "YYYY-MM-DD". The form validates typed dates. */
  readonly min?: string
  readonly error?: string
  readonly hint?: string
}

function displayOf(value: string): string {
  return isIsoDate(value) ? formatShortDate(value) : value
}

/**
 * Date typed as DD/MM/AAAA or picked from the calendar. The native control shows the browser's
 * format (often mm/dd/yyyy); this one is the same everywhere and still gives "YYYY-MM-DD".
 * Use it with the form library's Controller.
 */
export function DateField({ label, value, onChange, onBlur, min, ...rest }: DateFieldProps) {
  const today = useToday()
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState(() => displayOf(value))
  const [shownValue, setShownValue] = useState(value)
  // Changed from outside (the form was reset): show the new value.
  if (value !== shownValue) {
    setShownValue(value)
    setText(displayOf(value))
  }

  const change = (nextText: string, nextValue: string) => {
    setText(nextText)
    setShownValue(nextValue)
    onChange(nextValue)
  }

  const onType = (typed: string, isCaretAtEnd: boolean) => {
    // Only at the end: rewriting the text in the middle would move the caret.
    const nextText = isCaretAtEnd ? maskDate(typed) : typed
    change(nextText, parseShortDate(nextText) ?? nextText)
  }

  return (
    <>
      <TextField
        {...rest}
        label={label}
        value={text}
        placeholder="DD/MM/AAAA"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        onChange={({ target }) =>
          onType(target.value, target.selectionStart === target.value.length)
        }
        onBlur={() => {
          setText(displayOf(value))
          onBlur?.()
        }}
        trailing={
          <button
            type="button"
            aria-label={`Abrir calendario: ${label}`}
            onClick={() => setIsOpen(true)}
            className="focus-ring flex size-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-ink"
          >
            <CalendarDays aria-hidden className="size-5" />
          </button>
        }
      />
      <Modal isOpen={isOpen} title={label} onClose={() => setIsOpen(false)}>
        <MonthCalendar
          value={isIsoDate(value) ? value : null}
          today={today}
          minDate={min}
          arrowKeys="move"
          onChange={(day) => {
            change(formatShortDate(day), day)
            setIsOpen(false)
          }}
        />
      </Modal>
    </>
  )
}
