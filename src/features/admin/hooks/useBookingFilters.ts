import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { PAGE_PARAM } from '../links'
import { useUpdateParams } from './useUpdateParams'
import { parseStatusParam, STATUS_PARAM, toStatusParam } from '../statusParam'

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
  const [searchParams] = useSearchParams()
  const update = useUpdateParams()
  // Kept out of the URL: it holds names and phones.
  const [search, setSearchText] = useState('')
  const status = parseStatusParam(searchParams.get(STATUS_PARAM), statuses, defaultStatus)
  const pageNumber = Number(searchParams.get(PAGE_PARAM))

  return {
    status,
    setStatus: (next) => update({ [STATUS_PARAM]: toStatusParam(next), [PAGE_PARAM]: null }),
    search,
    setSearch: (text) => {
      setSearchText(text)
      if (searchParams.has(PAGE_PARAM)) {
        update({ [PAGE_PARAM]: null }, { replace: true })
      }
    },
    page: Number.isSafeInteger(pageNumber) && pageNumber > 1 ? pageNumber - 1 : 0,
    setPage: (next) =>
      update({
        [STATUS_PARAM]: toStatusParam(status),
        [PAGE_PARAM]: next > 0 ? String(next + 1) : null,
      }),
  }
}
