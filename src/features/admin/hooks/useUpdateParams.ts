import { useSearchParams, type NavigateOptions } from 'react-router'

/** Changes some query params (null removes one) and keeps the others. */
export function useUpdateParams() {
  const [, setSearchParams] = useSearchParams()
  return (changes: Readonly<Record<string, string | null>>, options?: NavigateOptions) =>
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      for (const [name, value] of Object.entries(changes)) {
        if (value === null) next.delete(name)
        else next.set(name, value)
      }
      return next
    }, options)
}
