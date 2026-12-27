import { useEffect, useRef, type ReactNode } from 'react'
import { Alert, Card, CardHeader, Spinner } from '../ui'
import { BookingCalendarCard } from './BookingCalendarCard'
import { NextAvailableDay } from './NextAvailableDay'
import type { BookingDaysSource } from './useBookingDays'

export interface DayStepProps {
  readonly source: BookingDaysSource
  readonly date: string | null
  readonly onDateChange: (isoDate: string) => void
  /** Name of what is chosen after the day, e.g. "Salidas". */
  readonly label: string
  readonly title: string
  readonly description: string
  /** Whether the data of the chosen day is still on its way. */
  readonly isLoading: boolean
  readonly loadError?: string
  /** Asks for the day. */
  readonly error?: string
  /** What there is to choose on that day. */
  readonly children: ReactNode
}

/** First step of a booking: the day and what it offers, together so nothing covers the calendar. */
export function DayStep({
  source,
  date,
  onDateChange,
  label,
  title,
  description,
  isLoading,
  loadError,
  error,
  children,
}: DayStepProps) {
  const details = useRef<HTMLElement>(null)
  // Set when a day is tapped, not when the customer comes back to this step.
  const shouldReveal = useRef(false)
  useEffect(() => {
    if (isLoading || !shouldReveal.current) return
    shouldReveal.current = false
    // On phones it is below the calendar (jsdom has no scrollIntoView).
    details.current?.scrollIntoView?.({ block: 'nearest' })
  }, [date, isLoading])

  const chooseDate = (isoDate: string) => {
    shouldReveal.current = true
    onDateChange(isoDate)
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[5fr_4fr] lg:grid-rows-[auto_1fr] lg:gap-6">
      <NextAvailableDay source={source} onSelect={chooseDate} className="lg:col-start-2" />
      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <BookingCalendarCard source={source} selectedDate={date} onSelect={chooseDate} />
      </div>
      <section
        ref={details}
        aria-label={label}
        aria-live="polite"
        className="scroll-my-20 lg:col-start-2"
      >
        <Card>
          <CardHeader title={title} description={description} />
          {date && loadError && <Alert tone="error">{loadError}</Alert>}
          {date && !loadError && isLoading && (
            <Spinner label={`Cargando ${label.toLowerCase()}…`} />
          )}
          {date && !loadError && !isLoading && children}
          {!date && error && <Alert tone="error">{error}</Alert>}
        </Card>
      </section>
    </div>
  )
}
