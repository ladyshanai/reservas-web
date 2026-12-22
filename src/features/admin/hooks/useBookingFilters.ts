import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { parseStatusParam, STATUS_PARAM, toStatusParam } from '../statusParam'

/** The page people see in the URL starts at 1 (?pagina=2). */
const PAGE_PARAM = 'pagina'

export interface BookingFilters {
  /** null is "Todos". */
  readonly status: BookingStatus | null
  readonly setStatus: (status: BookingStatus | null) => void
  readonly search: string
  readonly setSearch: (search: string) => void
  /** Starts at 0, and goes back to it when the status or the search change. */
  readonly page: number
  readonly setPage: (page: number) => void
}

/** What a list of bookings shows. Status and page live in the URL: reload and back keep them. */
export function useBookingFilters(
  statuses: readonly BookingStatus[],
  defaultStatus: BookingStatus,
): BookingFilters {
  const [searchParams, setSearchParams] = useSearchParams()
  // Kept out of the URL: it holds names and phones.
  const [search, setSearchText] = useState('')
  const status = parseStatusParam(searchParams.get(STATUS_PARAM), statuses, defaultStatus)
  const pageNumber = Number(searchParams.get(PAGE_PARAM))

  return {
    status,
    setStatus: (next) => setSearchParams({ [STATUS_PARAM]: toStatusParam(next) }),
    search,
    setSearch: (text) => {
      setSearchText(text)
      if (searchParams.has(PAGE_PARAM)) {
        setSearchParams({ [STATUS_PARAM]: toStatusParam(status) }, { replace: true })
      }
    },
    page: Number.isSafeInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0,
    setPage: (next) =>
      setSearchParams({
        [STATUS_PARAM]: toStatusParam(status),
        ...(next > 0 && { [PAGE_PARAM]: String(next + 1) }),
      }),
  }
}
