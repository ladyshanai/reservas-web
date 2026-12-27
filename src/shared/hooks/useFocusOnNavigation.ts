import { useEffect, useRef, type RefObject } from 'react'
import { useLocation } from 'react-router'

/**
 * Moves the focus to the content when the page changes, as a browser does on a full load: without it, a keyboard or
 * screen reader user stays on a link that may be gone. It leaves alone a page that already took the focus.
 */
export function useFocusOnNavigation(content: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    if (!content.current?.contains(document.activeElement)) {
      // The router decides where the page is scrolled to.
      content.current?.focus({ preventScroll: true })
    }
  }, [pathname, content])
}
