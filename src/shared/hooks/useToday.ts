import { useState } from 'react'
import { toIsoDate } from '../format/dates'

/** Today's local date ("YYYY-MM-DD"), fixed for the lifetime of the component. */
export function useToday(): string {
  const [today] = useState(() => toIsoDate(new Date()))
  return today
}
