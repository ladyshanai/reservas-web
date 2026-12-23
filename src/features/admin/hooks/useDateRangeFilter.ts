import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { isIsoDate } from '../../../shared/format/dates'
import { FROM_PARAM, PAGE_PARAM, TO_PARAM } from '../links'
import { useUpdateParams } from './useUpdateParams'

export interface DateRangeFilter {
  /** "YYYY-MM-DD", or what was typed while it is not a date yet. */
  readonly from: string
  readonly setFrom: (value: string) => void
  readonly to: string
  readonly setTo: (value: string) => void
  /** Something is written in one of them. */
  readonly isActive: boolean
  /** The range ends before it starts: nothing is filtered by date meanwhile. */
  readonly error: string | undefined
  /** The dates being applied: null while one is empty or unfinished, or the range is backwards. */
  readonly applied: { readonly from: string | null; readonly to: string | null }
  readonly includes: (isoDate: string) => boolean
  readonly clear: () => void
}

function dateParam(params: URLSearchParams, name: string): string {
  const value = params.get(name) ?? ''
  return isIsoDate(value) ? value : ''
}

/**
 * Two optional dates, both included. Unfinished dates are ignored; finished ones are copied to the
 * URL (?desde=2026-12-14&hasta=2026-12-20), so reload and links keep them. A new range starts again
 * from the first page.
 */
export function useDateRangeFilter(): DateRangeFilter {
  const [searchParams] = useSearchParams()
  const updateParams = useUpdateParams()
  const [from, setFrom] = useState(() => dateParam(searchParams, FROM_PARAM))
  const [to, setTo] = useState(() => dateParam(searchParams, TO_PARAM))
  const copyToUrl = (param: string, value: string) => {
    if (value === '' || isIsoDate(value))
      updateParams({ [param]: value || null, [PAGE_PARAM]: null }, { replace: true })
  }
  const start = isIsoDate(from) ? from : null
  const end = isIsoDate(to) ? to : null
  const isBackwards = start !== null && end !== null && end < start

  const applied = isBackwards ? { from: null, to: null } : { from: start, to: end }

  return {
    from,
    setFrom: (value) => {
      setFrom(value)
      copyToUrl(FROM_PARAM, value)
    },
    to,
    setTo: (value) => {
      setTo(value)
      copyToUrl(TO_PARAM, value)
    },
    isActive: from !== '' || to !== '',
    error: isBackwards ? 'Es anterior a «Desde»' : undefined,
    applied,
    includes: (date) =>
      (applied.from === null || date >= applied.from) &&
      (applied.to === null || date <= applied.to),
    clear: () => {
      setFrom('')
      setTo('')
      updateParams({ [FROM_PARAM]: null, [TO_PARAM]: null, [PAGE_PARAM]: null }, { replace: true })
    },
  }
}
