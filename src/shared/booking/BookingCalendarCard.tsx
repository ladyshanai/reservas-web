import { Card } from '../ui'
import { BookingCalendar, type BookingCalendarProps } from './BookingCalendar'

/** The calendar of a public booking page. On the narrowest phones it goes from edge to edge, to keep 44 px days. */
export function BookingCalendarCard(props: BookingCalendarProps) {
  return (
    <Card className="max-[359px]:-mx-4 max-[359px]:rounded-none max-[359px]:border-x-0">
      <BookingCalendar {...props} />
    </Card>
  )
}
