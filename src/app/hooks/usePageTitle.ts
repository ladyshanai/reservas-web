import { useEffect } from 'react'
import { useMatches } from 'react-router'
import { DEFAULT_TITLE } from '../../features/company'

/** What a route says about its page (its `handle`). */
export interface PageHandle {
  readonly title: string
}

function titleOf(handle: unknown): string | undefined {
  return (handle as Partial<PageHandle> | undefined)?.title
}

/** Names the browser tab after the page and the company, so tabs and history can be told apart. */
export function usePageTitle(companyName: string | undefined) {
  // The innermost route that has a title.
  const page = useMatches()
    .map(({ handle }) => titleOf(handle))
    .findLast(Boolean)
  useEffect(() => {
    if (!companyName) return
    document.title = page ? `${page} · ${companyName}` : companyName
    return () => {
      document.title = DEFAULT_TITLE
    }
  }, [page, companyName])
}
